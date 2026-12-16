import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ from: vi.fn(), sign: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from, storage: { from: () => ({ createSignedUrl: mocks.sign }) } } }));
import { resolveMockupMedia, storageIdentity } from "./mockup-media.server";
const own = "https://storage.example/storage/v1/object/public/job-attachments/own.png";
const other = "https://storage.example/storage/v1/object/public/job-attachments/other.png";
describe("shared mockup media", () => {
  beforeEach(() => {
    mocks.sign.mockReset().mockResolvedValue({ data: { signedUrl: "https://storage.example/signed-own.png" }, error: null });
    mocks.from.mockReset().mockImplementation((table: string) => ({ select: () => ({ eq: async () => ({ data: table === "jobs" ? [{ job_attachments: [{ file_url: own }] }] : [], error: null }) }) }));
  });
  it("signs only client-owned storage files, including slides", async () => {
    const result = await resolveMockupMedia("client", [{ content_url: own, thumbnail_url: other, slides: [{ url: own }] }], null, new Date(Date.now() + 86400000).toISOString());
    expect(result.posts).toEqual([{ content_url: "https://storage.example/signed-own.png", thumbnail_url: null, slides: [{ url: "https://storage.example/signed-own.png", thumbnail_url: null }] }]);
    expect(mocks.sign).toHaveBeenCalledTimes(1);
    expect(mocks.sign).toHaveBeenCalledWith("own.png", 3600);
  });
  it("recognizes the same storage object across signed and public urls", () => {
    expect(storageIdentity(own)?.key).toBe(storageIdentity(own.replace("/public/", "/sign/") + "?token=expired")?.key);
  });
  it("does not sign a file from another host with a matching path", async () => {
    const result = await resolveMockupMedia("client", [{ content_url: own.replace("storage.example", "other.example") }], null, new Date(Date.now() + 86400000).toISOString());
    expect(result.posts[0]?.content_url).toBeNull();
    expect(mocks.sign).not.toHaveBeenCalled();
  });
});
