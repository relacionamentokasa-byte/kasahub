import { afterEach, describe, expect, it, vi } from "vitest";
import { descriptionToPlainText, sanitizeJobDescription } from "./job-description";

const supabaseUrl = "https://example.supabase.co";

describe("job description sanitization", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("preserves formatting and images from the configured public-assets bucket", () => {
    vi.stubEnv("VITE_SUPABASE_URL", supabaseUrl);
    const src = `${supabaseUrl}/storage/v1/object/sign/public-assets/briefings/image.png?token=abc`;

    expect(
      sanitizeJobDescription(
        `<p><strong>Direção</strong></p><img src="${src}" alt="Referência">`,
      ),
    ).toBe(
      `<p><strong>Direção</strong></p><img src="${src}" alt="Referência">`,
    );
  });

  it("removes scripts, event handlers, data urls and external images", () => {
    vi.stubEnv("VITE_SUPABASE_URL", supabaseUrl);
    const sanitized = sanitizeJobDescription(
      '<script>alert(1)</script><img src="data:image/png;base64,abc" onerror="alert(1)"><img src="https://attacker.example/image.png"><p onclick="alert(1)">Texto</p>',
    );

    expect(sanitized).toBe("<p>Texto</p>");
  });

  it("keeps legacy plain-text exports free of image urls", () => {
    vi.stubEnv("VITE_SUPABASE_URL", supabaseUrl);
    const src = `${supabaseUrl}/storage/v1/object/public/public-assets/briefings/image.png`;

    expect(
      descriptionToPlainText(`<p>Texto do briefing</p><img src="${src}" alt="Arte">`),
    ).toBe("Texto do briefing");
  });
});
