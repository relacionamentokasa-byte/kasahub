import { beforeEach, describe, expect, it, vi } from "vitest";

type Handler = (args: { request: Request; params: { clientId: string; token: string } }) => Promise<Response>;
const mocks = vi.hoisted(() => ({
  routes: {} as Record<string, { server: { handlers: Record<string, Handler> } }>,
  requireTeamUser: vi.fn(),
  from: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({ createFileRoute: (path: string) => (options: { server: { handlers: Record<string, Handler> } }) => { mocks.routes[path] = options; return options; } }));
vi.mock("@/lib/job-share.server", () => ({ requireTeamUser: mocks.requireTeamUser }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from } }));
vi.mock("@/lib/mockup-media.server", () => ({ resolveMockupMedia: async (_client: string, posts: unknown) => ({ posts, logo_url: null }) }));
import "@/routes/api/mockups.$clientId";
import "@/routes/api/public/mockup-share.$token";

const clientId = "11111111-1111-4111-8111-111111111111";
const post = { id: "post-1", title: "Arte", content_url: "https://example.com/art.png", thumbnail_url: null, content_type: "image", format: "single", slides: [], mockupCaption: "Legenda do cliente" };
const call = (method: string, body?: unknown, token = "") => {
  const path = token ? "/api/public/mockup-share/$token" : "/api/mockups/$clientId";
  const handler = mocks.routes[path]?.server.handlers[method];
  if (!handler) throw new Error("Missing handler");
  return handler({ request: new Request(`https://kasahub.lovable.app/api/mockups/${clientId}`, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }), params: { clientId, token } });
};

describe("mockup profiles persistence and access", () => {
  let row: Record<string, unknown> | null;
  beforeEach(() => {
    row = null;
    mocks.requireTeamUser.mockReset().mockResolvedValue({ id: "team-user" });
    mocks.from.mockReset().mockImplementation(() => {
      const filters: Record<string, unknown> = {};
      const result = () => ({ data: row && Object.entries(filters).every(([key, value]) => row?.[key] === value) ? row : null, error: null });
      const query = {
        select: vi.fn(() => query),
        eq: vi.fn((key: string, value: unknown) => { filters[key] = value; return query; }),
        gt: vi.fn((_key: string, value: string) => { if (row && String(row["share_expires_at"]) <= value) filters["expired"] = false; return query; }),
        upsert: vi.fn((payload: Record<string, unknown>) => { row = { posts: [], ...row, ...payload }; return query; }),
        single: vi.fn(async () => result()),
        maybeSingle: vi.fn(async () => result()),
      };
      return query;
    });
  });

  it.each(["GET", "PUT", "POST"])("rejects %s when the caller is not a team member", async (method) => {
    mocks.requireTeamUser.mockResolvedValue(null);
    expect((await call(method)).status).toBe(401);
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("saves posts and reloads their captions in order for the same client", async () => {
    expect((await call("PUT", { posts: [post, { ...post, id: "post-2", mockupCaption: "Segunda legenda" }] })).status).toBe(200);
    const response = await call("GET");
    expect((await response.json()).profile.posts.map((item: { mockupCaption: string }) => item.mockupCaption)).toEqual(["Legenda do cliente", "Segunda legenda"]);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });

  it("generates a hashed share token without replacing saved posts", async () => {
    await call("PUT", { posts: [post] });
    const response = await call("POST");
    const body = await response.json();
    expect(body.profile.posts).toEqual([post]);
    const token = new URL(body.share_url).pathname.split("/").pop();
    expect(row?.["share_token_hash"]).not.toBe(token);
    expect(String(row?.["share_token_hash"])).toHaveLength(64);
    expect((await call("GET", undefined, token)).status).toBe(200);
    expect((await call("GET", undefined, "x".repeat(43))).status).toBe(410);
  });

  it("rejects invalid content without writing a partial profile", async () => {
    expect((await call("PUT", { posts: [{ ...post, content_url: "not-a-url" }] })).status).toBe(400);
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("rejects malformed and expired public tokens", async () => {
    expect((await call("GET", undefined, "invalid")).status).toBe(410);
    expect(mocks.from).not.toHaveBeenCalled();
    await call("PUT", { posts: [post] });
    const body = await (await call("POST")).json();
    const token = new URL(body.share_url).pathname.split("/").pop();
    if (row) row["share_expires_at"] = "2000-01-01T00:00:00Z";
    expect((await call("GET", undefined, token)).status).toBe(410);
  });
});