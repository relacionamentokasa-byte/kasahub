import { afterEach, describe, expect, it, vi } from "vitest";

const { savedFileNames } = vi.hoisted(() => ({ savedFileNames: [] as string[] }));

vi.mock("jspdf", async () => {
  const actual = await vi.importActual<typeof import("jspdf")>("jspdf");

  class TestJsPDF extends actual.default {
    constructor(options?: import("jspdf").jsPDFOptions) {
      super(options);
      this.save = ((filename?: string) => {
        savedFileNames.push(filename ?? "generated.pdf");
        return this;
      }) as unknown as typeof this.save;
    }
  }

  return { ...actual, default: TestJsPDF };
});

import {
  exportJobBriefingPdf,
  parseBriefingBlocks,
  type BriefingInlineRun,
} from "./job-briefing-export";

const supabaseUrl = "https://example.supabase.co";

describe("briefing PDF content parser", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("preserves headings and inline rich-text marks", () => {
    vi.stubEnv("VITE_SUPABASE_URL", supabaseUrl);

    const blocks = parseBriefingBlocks(
      "<h2>Direção</h2><p>Texto <strong>forte</strong>, <em>ênfase</em> e <u>link visual</u>.</p>",
    );

    expect(blocks).toHaveLength(2);
    expect(blocks[0]).toMatchObject({ kind: "text", heading: 2 });
    const runs = (blocks[1] as { kind: "text"; lines: BriefingInlineRun[][] }).lines[0];
    expect(runs.map((run) => run.text).join("")).toBe("Texto forte, ênfase e link visual.");
    expect(runs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ text: expect.stringContaining("forte"), bold: true }),
        expect.objectContaining({ text: expect.stringContaining("ênfase"), italic: true }),
        expect.objectContaining({ text: expect.stringContaining("link visual"), underline: true }),
      ]),
    );
  });

  it("creates ordered and unordered list blocks", () => {
    vi.stubEnv("VITE_SUPABASE_URL", supabaseUrl);

    const blocks = parseBriefingBlocks(
      "<ul><li>Primeiro item</li><li>Segundo item</li></ul><ol><li>Etapa A</li><li>Etapa B</li></ol>",
    );

    expect(blocks).toEqual([
      {
        kind: "list",
        ordered: false,
        items: [
          [[{ text: "Primeiro item", bold: false, italic: false, underline: false }]],
          [[{ text: "Segundo item", bold: false, italic: false, underline: false }]],
        ],
      },
      {
        kind: "list",
        ordered: true,
        items: [
          [[{ text: "Etapa A", bold: false, italic: false, underline: false }]],
          [[{ text: "Etapa B", bold: false, italic: false, underline: false }]],
        ],
      },
    ]);
  });

  it("keeps only safe storage images after sanitization", () => {
    vi.stubEnv("VITE_SUPABASE_URL", supabaseUrl);
    const safeImage = `${supabaseUrl}/storage/v1/object/sign/public-assets/briefings/reference.png?token=abc`;

    const blocks = parseBriefingBlocks(
      `<p>Referência</p><img src="${safeImage}" alt="Imagem segura"><img src="data:image/png;base64,abc" alt="Base64"><img src="https://attacker.example/image.png" alt="Externa">`,
    );

    expect(blocks).toContainEqual({
      kind: "image",
      src: safeImage,
      alt: "Imagem segura",
    });
    expect(blocks.filter((block) => block.kind === "image")).toHaveLength(1);
  });

  it("preserves explicit line breaks and accented text", () => {
    vi.stubEnv("VITE_SUPABASE_URL", supabaseUrl);

    const blocks = parseBriefingBlocks("<p>ação<br>criação e estratégia</p>");

    expect(blocks).toEqual([
      {
        kind: "text",
        lines: [
          [{ text: "ação", bold: false, italic: false, underline: false }],
          [{ text: "criação e estratégia", bold: false, italic: false, underline: false }],
        ],
      },
    ]);
  });

  it("builds and saves a multi-page PDF without the HTML renderer", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", supabaseUrl);
    const paragraph = "Texto de briefing com acentuação, direção e estratégia. ".repeat(120);

    await exportJobBriefingPdf({
      jobTitle: "Campanha de verão",
      jobCode: "ABC12345",
      description: `<h2>Conceito</h2><p>${paragraph}</p><ul><li>Entrega principal</li><li>Revisão final</li></ul>`,
      clientName: "Cliente Kasa",
      projectName: "Campanha editorial",
      planningMonth: "2026-12",
      dueDate: "2026-12-20",
    });

    expect(savedFileNames).toEqual(["briefing-campanha-de-verao.pdf"]);
  });
});
