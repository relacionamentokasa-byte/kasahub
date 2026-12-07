import { sanitizeJobDescription } from "@/lib/job-description";

export type BriefingPdfData = {
  jobTitle: string;
  jobCode: string;
  description: string | null | undefined;
  clientName?: string | null;
  projectName?: string | null;
  planningMonth?: string | null;
  dueDate?: string | null;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatDate(value?: string | null): string | null {
  if (!value) return null;
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("pt-BR").format(date);
}

function formatMonth(value?: string | null): string | null {
  if (!value) return null;
  const match = value.match(/^(\d{4})-(\d{2})/);
  if (!match) return value;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  return new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
  }).format(date);
}

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70);
}

function buildBriefingHtml(data: BriefingPdfData): string {
  const metadata = [
    data.clientName ? ["Cliente", data.clientName] : null,
    data.projectName ? ["Projeto / campanha", data.projectName] : null,
    data.planningMonth ? ["Planejamento", formatMonth(data.planningMonth)] : null,
    data.dueDate ? ["Prazo", formatDate(data.dueDate)] : null,
  ].filter((item): item is [string, string] => Boolean(item?.[1]));
  const description = sanitizeJobDescription(data.description ?? "");

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  html { background: #eef2f1; }
  body { margin: 0; padding: 32px; color: #0f1719; background: #eef2f1; font-family: Arial, Helvetica, sans-serif; }
  .briefing-sheet { width: 794px; min-height: 1123px; margin: 0 auto; background: #ffffff; box-shadow: 0 18px 60px rgba(12,22,24,.14); }
  .hero { min-height: 220px; padding: 46px 52px 42px; color: #f4f7f5; background: #0c1618; border-top: 7px solid #ffbc45; }
  .brand { display: flex; align-items: baseline; gap: 9px; margin-bottom: 42px; font-size: 22px; font-weight: 900; letter-spacing: .14em; }
  .brand span { color: #ffbc45; }
  .kicker { margin: 0 0 10px; color: #ffbc45; font-size: 11px; font-weight: 800; letter-spacing: .18em; text-transform: uppercase; }
  h1 { max-width: 650px; margin: 0; font-size: 35px; line-height: 1.1; letter-spacing: -.025em; overflow-wrap: anywhere; }
  .job-code { margin-top: 14px; color: #9cb1b0; font-size: 12px; letter-spacing: .08em; }
  .metadata { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1px; background: #dfe6e4; border-bottom: 1px solid #dfe6e4; }
  .meta { min-height: 82px; padding: 20px 28px; background: #f6f8f7; }
  .meta-label { margin-bottom: 7px; color: #6b807f; font-size: 10px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; }
  .meta-value { color: #142124; font-size: 15px; font-weight: 700; line-height: 1.35; }
  .content { padding: 42px 52px 58px; }
  .section-title { display: flex; align-items: center; gap: 12px; margin: 0 0 28px; color: #142124; font-size: 13px; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; }
  .section-title::before { content: ""; width: 28px; height: 4px; background: #ffbc45; }
  .briefing { color: #263537; font-size: 15px; line-height: 1.7; overflow-wrap: anywhere; orphans: 3; widows: 3; }
  .briefing p { margin: 0 0 15px; break-inside: avoid; page-break-inside: avoid; }
  .briefing h1, .briefing h2, .briefing h3 { margin: 28px 0 12px; color: #142124; line-height: 1.25; break-after: avoid; page-break-after: avoid; break-inside: avoid; page-break-inside: avoid; }
  .briefing h1 { font-size: 25px; }
  .briefing h2 { font-size: 21px; }
  .briefing h3 { font-size: 18px; }
  .briefing ul, .briefing ol { margin: 0 0 18px; padding-left: 24px; }
  .briefing li { margin: 5px 0; break-inside: avoid; page-break-inside: avoid; }
  .briefing img { display: block; max-width: 100%; max-height: 720px; width: auto; height: auto; margin: 24px auto; border: 1px solid #dfe6e4; border-radius: 10px; break-inside: avoid; page-break-inside: avoid; object-fit: contain; }
  .empty { padding: 34px; color: #6b807f; background: #f6f8f7; border: 1px dashed #bfcac8; border-radius: 10px; text-align: center; break-inside: avoid; page-break-inside: avoid; }
  .footer { display: flex; justify-content: space-between; gap: 16px; margin: 30px 52px 0; padding: 20px 0 30px; color: #6b807f; border-top: 1px solid #dfe6e4; font-size: 10px; letter-spacing: .06em; break-inside: avoid; page-break-inside: avoid; }
</style>
</head>
<body>
  <main class="briefing-sheet">
    <header class="hero">
      <div class="brand">KASA <span>HUB</span></div>
      <p class="kicker">Briefing de criação</p>
      <h1>${escapeHtml(data.jobTitle)}</h1>
      <div class="job-code">JOB ${escapeHtml(data.jobCode)}</div>
    </header>
    ${metadata.length > 0 ? `<section class="metadata">${metadata.map(([label, value]) => `<div class="meta"><div class="meta-label">${escapeHtml(label)}</div><div class="meta-value">${escapeHtml(value)}</div></div>`).join("")}</section>` : ""}
    <section class="content">
      <h2 class="section-title">Direcionamento criativo</h2>
      <div class="briefing">${description || '<div class="empty">Nenhum briefing foi preenchido para este job.</div>'}</div>
    </section>
    <footer class="footer"><span>Documento gerado pelo KASA HUB</span><span>${escapeHtml(new Intl.DateTimeFormat("pt-BR").format(new Date()))}</span></footer>
  </main>
</body>
</html>`;
}

async function waitForImages(document: Document): Promise<void> {
  const images = Array.from(document.images);
  await Promise.race([
    Promise.all(
      images.map(async (image) => {
        if (image.complete) return;
        await new Promise<void>((resolve) => {
          image.addEventListener("load", () => resolve(), { once: true });
          image.addEventListener("error", () => resolve(), { once: true });
        });
      }),
    ),
    new Promise<void>((resolve) => setTimeout(resolve, 10_000)),
  ]);
}

function addPdfCompatibilityStyles(document: Document): void {
  const style = document.createElement("style");
  style.textContent = `
    .briefing-sheet, .briefing-sheet * {
      border-color: #dfe6e4 !important;
    }
    .briefing-sheet {
      color: #0f1719 !important;
      background-color: #ffffff !important;
    }
    .briefing-sheet .hero {
      color: #f4f7f5 !important;
      background-color: #0c1618 !important;
      border-top-color: #ffbc45 !important;
    }
    .briefing-sheet .brand span,
    .briefing-sheet .kicker,
    .briefing-sheet .section-title::before {
      color: #ffbc45 !important;
      background-color: #ffbc45 !important;
    }
    .briefing-sheet .job-code {
      color: #9cb1b0 !important;
    }
    .briefing-sheet .meta {
      background-color: #f6f8f7 !important;
    }
    .briefing-sheet .meta-label,
    .briefing-sheet .footer,
    .briefing-sheet .empty {
      color: #6b807f !important;
    }
    .briefing-sheet .meta-value,
    .briefing-sheet .section-title,
    .briefing-sheet .briefing h1,
    .briefing-sheet .briefing h2,
    .briefing-sheet .briefing h3 {
      color: #142124 !important;
    }
    .briefing-sheet .briefing {
      color: #263537 !important;
    }
    .briefing-sheet .empty {
      background-color: #f6f8f7 !important;
      border-color: #bfcac8 !important;
    }
  `;
  document.head.appendChild(style);
}

function inlineComputedStyles(root: HTMLElement): void {
  const elements = [root, ...Array.from(root.querySelectorAll<HTMLElement>("*"))];
  const unsupportedColor = /(?:lab|lch|oklab|oklch|color)\(/i;

  for (const element of elements) {
    const computed = element.ownerDocument.defaultView?.getComputedStyle(element);
    if (!computed) continue;

    for (let index = 0; index < computed.length; index += 1) {
      const property = computed.item(index);
      if (property.startsWith("--")) continue;

      const value = computed.getPropertyValue(property);
      if (!value) continue;
      if (unsupportedColor.test(value)) {
        const fallback = property.includes("background")
          ? "transparent"
          : property.includes("shadow")
            ? "none"
            : "#263537";
        element.style.setProperty(property, fallback);
        continue;
      }
      element.style.setProperty(property, value);
    }
  }
}

export async function exportJobBriefingPdf(data: BriefingPdfData): Promise<void> {
  const iframe = document.createElement("iframe");
  iframe.style.cssText =
    "position:fixed;right:0;bottom:0;width:900px;height:1200px;opacity:0;border:0;pointer-events:none;z-index:-1;";
  document.body.appendChild(iframe);

  try {
    const iframeDocument = iframe.contentWindow?.document;
    if (!iframeDocument) throw new Error("Não foi possível preparar o PDF.");
    iframeDocument.open();
    iframeDocument.write(buildBriefingHtml(data));
    iframeDocument.close();

    await new Promise((resolve) => setTimeout(resolve, 150));
    await waitForImages(iframeDocument);
    await iframeDocument.fonts?.ready;

    const { jsPDF } = await import("jspdf");
    const sheet = iframeDocument.querySelector(".briefing-sheet") as HTMLElement | null;
    if (!sheet) throw new Error("Não foi possível montar o conteúdo do briefing.");

    addPdfCompatibilityStyles(iframeDocument);
    const briefingStyles = iframeDocument.querySelector("style")?.cloneNode(true);
    if (briefingStyles) sheet.prepend(briefingStyles);
    inlineComputedStyles(sheet);

    const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const fileName = `briefing-${slugify(data.jobTitle) || data.jobCode}.pdf`;

    const hostDocumentElement = document.documentElement;
    const hostBody = document.body;
    const previousRootBackground = hostDocumentElement.style.getPropertyValue("background-color");
    const previousRootBackgroundPriority =
      hostDocumentElement.style.getPropertyPriority("background-color");
    const previousBodyBackground = hostBody.style.getPropertyValue("background-color");
    const previousBodyBackgroundPriority = hostBody.style.getPropertyPriority("background-color");
    hostDocumentElement.style.setProperty("background-color", "#ffffff", "important");
    hostBody.style.setProperty("background-color", "#ffffff", "important");

    try {
      await new Promise<void>((resolve, reject) => {
        pdf
          .html(sheet, {
            x: 0,
            y: 0,
            width: pageWidth,
            margin: 0,
            autoPaging: "text",
            windowWidth: sheet.scrollWidth,
            html2canvas: {
              scale: 2,
              useCORS: true,
              allowTaint: false,
              backgroundColor: "#ffffff",
              foreignObjectRendering: false,
              logging: false,
              onclone: (clonedDocument) => {
                const compatibilityStyles = clonedDocument.createElement("style");
                compatibilityStyles.textContent = `
                  .briefing-sheet, .briefing-sheet * {
                    border-color: #dfe6e4 !important;
                  }
                  .briefing-sheet {
                    color: #0f1719 !important;
                    background-color: #ffffff !important;
                  }
                  .briefing-sheet .hero {
                    color: #f4f7f5 !important;
                    background-color: #0c1618 !important;
                    border-top-color: #ffbc45 !important;
                  }
                  .briefing-sheet .empty {
                    border-color: #bfcac8 !important;
                  }
                `;
                clonedDocument.head.appendChild(compatibilityStyles);
              },
            },
            callback: (document) => {
              document.save(fileName);
              resolve();
            },
          })
          .catch(reject);
      });
    } finally {
      if (previousRootBackground) {
        hostDocumentElement.style.setProperty(
          "background-color",
          previousRootBackground,
          previousRootBackgroundPriority,
        );
      } else {
        hostDocumentElement.style.removeProperty("background-color");
      }
      if (previousBodyBackground) {
        hostBody.style.setProperty(
          "background-color",
          previousBodyBackground,
          previousBodyBackgroundPriority,
        );
      } else {
        hostBody.style.removeProperty("background-color");
      }
    }
  } finally {
    iframe.remove();
  }
}
