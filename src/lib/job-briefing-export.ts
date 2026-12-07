import jsPDF from "jspdf";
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

export type BriefingInlineRun = {
  text: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
};

type BriefingTextBlock = {
  kind: "text";
  heading?: 1 | 2 | 3;
  lines: BriefingInlineRun[][];
};

type BriefingListBlock = {
  kind: "list";
  ordered: boolean;
  items: BriefingInlineRun[][][];
};

type BriefingImageBlock = {
  kind: "image";
  src: string;
  alt: string;
};

export type BriefingBlock = BriefingTextBlock | BriefingListBlock | BriefingImageBlock;

type InlineStyle = Omit<BriefingInlineRun, "text">;

const COLORS = {
  dark: [12, 22, 24] as [number, number, number],
  ink: [15, 23, 25] as [number, number, number],
  text: [38, 53, 55] as [number, number, number],
  muted: [107, 128, 127] as [number, number, number],
  sub: [156, 177, 176] as [number, number, number],
  brand: [255, 188, 69] as [number, number, number],
  border: [223, 230, 228] as [number, number, number],
  borderMuted: [191, 202, 200] as [number, number, number],
  soft: [246, 248, 247] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
};

const DEFAULT_INLINE_STYLE: InlineStyle = {
  bold: false,
  italic: false,
  underline: false,
};

function sameStyle(left: InlineStyle, right: InlineStyle): boolean {
  return (
    left.bold === right.bold && left.italic === right.italic && left.underline === right.underline
  );
}

function normalizeInlineText(value: string): string {
  return value.replace(/\s+/g, " ");
}

function appendInlineText(lines: BriefingInlineRun[][], value: string, style: InlineStyle): void {
  const text = normalizeInlineText(value);
  if (!text) return;

  const line = lines[lines.length - 1];
  const previous = line[line.length - 1];
  if (previous && sameStyle(previous, style)) {
    previous.text += text;
    return;
  }

  line.push({ text, ...style });
}

function appendLineBreak(lines: BriefingInlineRun[][]): void {
  if (lines[lines.length - 1].length === 0 && lines.length > 1) return;
  lines.push([]);
}

function collectInlineContent(
  node: Node,
  lines: BriefingInlineRun[][],
  style: InlineStyle = DEFAULT_INLINE_STYLE,
): void {
  if (node.nodeType === Node.TEXT_NODE) {
    appendInlineText(lines, node.textContent ?? "", style);
    return;
  }

  if (!(node instanceof Element)) return;
  const tag = node.tagName.toLowerCase();

  if (tag === "br") {
    appendLineBreak(lines);
    return;
  }

  if (tag === "img") return;

  const nextStyle: InlineStyle = {
    bold: style.bold || tag === "strong" || tag === "b",
    italic: style.italic || tag === "em" || tag === "i",
    underline: style.underline || tag === "u",
  };

  node.childNodes.forEach((child) => collectInlineContent(child, lines, nextStyle));
}

function parseInlineLines(element: Element): BriefingInlineRun[][] {
  const lines: BriefingInlineRun[][] = [[]];
  element.childNodes.forEach((child) => collectInlineContent(child, lines));
  return lines;
}

function hasInlineContent(lines: BriefingInlineRun[][]): boolean {
  return lines.some((line) => line.some((run) => run.text.trim().length > 0));
}

function parseTextElement(element: Element, blocks: BriefingBlock[]): void {
  const lines = parseInlineLines(element);
  if (hasInlineContent(lines)) {
    const tag = element.tagName.toLowerCase();
    const heading =
      tag === "h1" || tag === "h2" || tag === "h3" ? (Number(tag[1]) as 1 | 2 | 3) : undefined;
    blocks.push({ kind: "text", heading, lines });
  }

  element.querySelectorAll("img").forEach((image) => {
    blocks.push({
      kind: "image",
      src: image.getAttribute("src") ?? "",
      alt: image.getAttribute("alt") ?? "Imagem do briefing",
    });
  });
}

function parseListElement(element: Element, blocks: BriefingBlock[]): void {
  const ordered = element.tagName.toLowerCase() === "ol";
  const items = Array.from(element.children)
    .filter((child) => child.tagName.toLowerCase() === "li")
    .map((item) => parseInlineLines(item));

  if (items.some(hasInlineContent)) {
    blocks.push({ kind: "list", ordered, items });
  }

  element.querySelectorAll("img").forEach((image) => {
    blocks.push({
      kind: "image",
      src: image.getAttribute("src") ?? "",
      alt: image.getAttribute("alt") ?? "Imagem do briefing",
    });
  });
}

export function parseBriefingBlocks(value: string | null | undefined): BriefingBlock[] {
  const sanitized = sanitizeJobDescription(value ?? "");
  if (!sanitized) return [];

  const document = new DOMParser().parseFromString(`<div>${sanitized}</div>`, "text/html");
  const root = document.body.firstElementChild;
  if (!root) return [];

  const blocks: BriefingBlock[] = [];
  let looseLines: BriefingInlineRun[][] = [[]];

  const flushLooseText = () => {
    if (hasInlineContent(looseLines)) {
      blocks.push({ kind: "text", lines: looseLines });
    }
    looseLines = [[]];
  };

  root.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      appendInlineText(looseLines, node.textContent ?? "", DEFAULT_INLINE_STYLE);
      return;
    }

    if (!(node instanceof Element)) return;
    const tag = node.tagName.toLowerCase();

    if (tag === "p" || tag === "h1" || tag === "h2" || tag === "h3") {
      flushLooseText();
      parseTextElement(node, blocks);
      return;
    }

    if (tag === "ul" || tag === "ol") {
      flushLooseText();
      parseListElement(node, blocks);
      return;
    }

    if (tag === "img") {
      flushLooseText();
      blocks.push({
        kind: "image",
        src: node.getAttribute("src") ?? "",
        alt: node.getAttribute("alt") ?? "Imagem do briefing",
      });
      return;
    }

    collectInlineContent(node, looseLines);
  });

  flushLooseText();
  return blocks;
}

function sanitizePdfText(value: string): string {
  return value
    .normalize("NFC")
    .split("")
    .filter((character) => character === "\n" || character.charCodeAt(0) <= 255)
    .join("")
    .replace(/[ \t\f\v]+/g, " ")
    .trim();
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

function fontStyle(run: InlineStyle): "normal" | "bold" | "italic" | "bolditalic" {
  if (run.bold && run.italic) return "bolditalic";
  if (run.bold) return "bold";
  if (run.italic) return "italic";
  return "normal";
}

function runWidth(pdf: jsPDF, run: BriefingInlineRun): number {
  pdf.setFont("helvetica", fontStyle(run));
  return pdf.getTextWidth(run.text);
}

function wrapRuns(pdf: jsPDF, runs: BriefingInlineRun[], maxWidth: number): BriefingInlineRun[][] {
  const lines: BriefingInlineRun[][] = [];
  let current: BriefingInlineRun[] = [];
  let currentWidth = 0;

  const pushLine = () => {
    if (current.length > 0) lines.push(current);
    current = [];
    currentWidth = 0;
  };

  for (const run of runs) {
    const words = sanitizePdfText(run.text).split(/\s+/).filter(Boolean);
    for (const word of words) {
      const candidate: BriefingInlineRun = { ...run, text: word };
      const space = current.length > 0 ? runWidth(pdf, { ...run, text: " " }) : 0;
      const width = runWidth(pdf, candidate);

      if (current.length > 0 && currentWidth + space + width > maxWidth) {
        pushLine();
      }

      if (width > maxWidth && current.length === 0) {
        let fragment = "";
        for (const character of word) {
          const next = fragment + character;
          if (runWidth(pdf, { ...run, text: next }) > maxWidth && fragment) {
            current.push({ ...run, text: fragment });
            pushLine();
            fragment = character;
          } else {
            fragment = next;
          }
        }
        if (fragment) {
          current.push({ ...run, text: fragment });
          currentWidth = runWidth(pdf, { ...run, text: fragment });
        }
        continue;
      }

      if (current.length > 0) {
        const previous = current[current.length - 1];
        if (sameStyle(previous, run)) {
          previous.text += ` ${word}`;
        } else {
          current.push({ ...run, text: ` ${word}` });
        }
      } else {
        current.push(candidate);
      }
      currentWidth += (current.length > 1 || current[0].text !== word ? space : 0) + width;
    }
  }

  pushLine();
  return lines;
}

function wrapBlockLines(
  pdf: jsPDF,
  lines: BriefingInlineRun[][],
  maxWidth: number,
): BriefingInlineRun[][] {
  return lines.flatMap((line) => {
    if (!hasInlineContent([line])) return [[]];
    return wrapRuns(pdf, line, maxWidth);
  });
}

type LoadedImage = {
  dataUrl: string;
  format: "PNG" | "JPEG";
  width: number;
  height: number;
};

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("Não foi possível ler a imagem."));
    reader.readAsDataURL(blob);
  });
}

function loadImageElement(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Não foi possível decodificar a imagem."));
    image.src = dataUrl;
  });
}

async function loadBriefingImage(src: string): Promise<LoadedImage | null> {
  if (!src || src.startsWith("data:") || src.startsWith("blob:")) return null;

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8_000);

  try {
    const response = await fetch(src, { signal: controller.signal });
    if (!response.ok) return null;
    const blob = await response.blob();
    const dataUrl = await readBlobAsDataUrl(blob);
    const image = await loadImageElement(dataUrl);
    const mime = blob.type.toLowerCase();
    const directFormat =
      mime === "image/png" ? "PNG" : mime === "image/jpeg" || mime === "image/jpg" ? "JPEG" : null;

    if (directFormat) {
      return {
        dataUrl,
        format: directFormat,
        width: image.naturalWidth || image.width || 1,
        height: image.naturalHeight || image.height || 1,
      };
    }

    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth || image.width || 1;
    canvas.height = image.naturalHeight || image.height || 1;
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.drawImage(image, 0, 0);

    return {
      dataUrl: canvas.toDataURL("image/png"),
      format: "PNG",
      width: canvas.width,
      height: canvas.height,
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}

function drawRun(pdf: jsPDF, run: BriefingInlineRun, x: number, y: number): number {
  pdf.setFont("helvetica", fontStyle(run));
  pdf.setTextColor(...COLORS.text);
  pdf.text(run.text, x, y);
  const width = pdf.getTextWidth(run.text);
  if (run.underline) {
    pdf.setDrawColor(...COLORS.text);
    pdf.setLineWidth(0.45);
    pdf.line(x, y + 1.5, x + width, y + 1.5);
  }
  return width;
}

export async function exportJobBriefingPdf(data: BriefingPdfData): Promise<void> {
  const pdf = new jsPDF({ unit: "pt", format: "a4", orientation: "portrait" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;
  const bottomLimit = pageHeight - 54;
  const fileName = `briefing-${slugify(data.jobTitle) || data.jobCode}.pdf`;
  const blocks = parseBriefingBlocks(data.description);
  const imageBlocks = blocks.filter((block): block is BriefingImageBlock => block.kind === "image");
  const loadedImages = new Map<string, LoadedImage | null>();

  await Promise.all(
    imageBlocks.map(async (block) => {
      if (!loadedImages.has(block.src))
        loadedImages.set(block.src, await loadBriefingImage(block.src));
    }),
  );

  let cursorY = 0;

  const drawFooter = () => {
    const totalPages = pdf.getNumberOfPages();
    for (let page = 1; page <= totalPages; page += 1) {
      pdf.setPage(page);
      pdf.setDrawColor(...COLORS.border);
      pdf.setLineWidth(0.6);
      pdf.line(margin, pageHeight - 36, pageWidth - margin, pageHeight - 36);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);
      pdf.setTextColor(...COLORS.muted);
      pdf.text("Documento gerado pelo KASA HUB", margin, pageHeight - 21);
      pdf.text(`Página ${page} de ${totalPages}`, pageWidth - margin, pageHeight - 21, {
        align: "right",
      });
    }
  };

  const addContentPage = () => {
    pdf.addPage();
    pdf.setFillColor(...COLORS.dark);
    pdf.rect(0, 0, pageWidth, 34, "F");
    pdf.setFillColor(...COLORS.brand);
    pdf.rect(0, 0, pageWidth, 3, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.setTextColor(...COLORS.brand);
    pdf.text("KASA HUB", margin, 22);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(...COLORS.white);
    pdf.text(sanitizePdfText(data.jobTitle), pageWidth - margin, 22, { align: "right" });
    cursorY = 58;
  };

  const ensureSpace = (height: number, keepTogether = false) => {
    if (cursorY + height <= bottomLimit) return;
    addContentPage();
    if (keepTogether && height > bottomLimit - 58) return;
  };

  const drawHeading = (text: string, level: 1 | 2 | 3) => {
    const size = level === 1 ? 18 : level === 2 ? 15 : 13;
    const lineHeight = size * 1.3;
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(size);
    const lines = pdf.splitTextToSize(sanitizePdfText(text), contentWidth);
    ensureSpace(lines.length * lineHeight + 18, true);
    pdf.setTextColor(...COLORS.ink);
    pdf.text(lines, margin, cursorY);
    cursorY += lines.length * lineHeight + 12;
  };

  const drawTextLines = (
    lines: BriefingInlineRun[][],
    options?: { color?: [number, number, number]; lineHeight?: number },
  ) => {
    const lineHeight = options?.lineHeight ?? 18;
    for (const line of lines) {
      ensureSpace(lineHeight);
      if (line.length === 0) {
        cursorY += lineHeight;
        continue;
      }
      let x = margin;
      for (const run of line) x += drawRun(pdf, run, x, cursorY);
      cursorY += lineHeight;
    }
  };

  const drawTextBlock = (block: BriefingTextBlock) => {
    if (block.heading) {
      const text = block.lines.map((line) => line.map((run) => run.text).join(" ")).join(" ");
      drawHeading(text, block.heading);
      return;
    }

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);
    const lines = wrapBlockLines(pdf, block.lines, contentWidth);
    drawTextLines(lines, { lineHeight: 17 });
    cursorY += 9;
  };

  const drawListBlock = (block: BriefingListBlock) => {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);
    block.items.forEach((item, index) => {
      const wrapped = wrapBlockLines(pdf, item, contentWidth - 22);
      wrapped.forEach((line, lineIndex) => {
        ensureSpace(17);
        if (lineIndex === 0) {
          pdf.setFont("helvetica", "bold");
          pdf.setTextColor(...COLORS.text);
          pdf.text(block.ordered ? `${index + 1}.` : "-", margin, cursorY);
        }
        let x = margin + 22;
        for (const run of line) x += drawRun(pdf, run, x, cursorY);
        cursorY += 17;
      });
    });
    cursorY += 8;
  };

  const drawImageBlock = (block: BriefingImageBlock) => {
    const image = loadedImages.get(block.src);
    if (!image) {
      pdf.setFont("helvetica", "italic");
      pdf.setFontSize(10);
      pdf.setTextColor(...COLORS.muted);
      const fallback = wrapRuns(
        pdf,
        [{ text: `[Imagem indisponível: ${sanitizePdfText(block.alt)}]`, ...DEFAULT_INLINE_STYLE }],
        contentWidth,
      );
      drawTextLines(fallback, { lineHeight: 15 });
      cursorY += 9;
      return;
    }

    const maxHeight = 300;
    const scale = Math.min(contentWidth / image.width, maxHeight / image.height, 1);
    const width = image.width * scale;
    const height = image.height * scale;
    ensureSpace(height + 30, true);
    const x = margin + (contentWidth - width) / 2;
    pdf.setDrawColor(...COLORS.border);
    pdf.setLineWidth(0.8);
    pdf.roundedRect(x - 5, cursorY - 5, width + 10, height + 10, 6, 6, "S");
    pdf.addImage(image.dataUrl, image.format, x, cursorY, width, height, undefined, "FAST");
    cursorY += height + 25;
  };

  const metadata = [
    data.clientName ? ["Cliente", data.clientName] : null,
    data.projectName ? ["Projeto / campanha", data.projectName] : null,
    data.planningMonth ? ["Planejamento", formatMonth(data.planningMonth)] : null,
    data.dueDate ? ["Prazo", formatDate(data.dueDate)] : null,
  ].filter((item): item is [string, string] => Boolean(item?.[1]));

  const title = sanitizePdfText(data.jobTitle) || "Briefing de criação";
  pdf.setFont("helvetica", "bold");
  let titleSize = 27;
  pdf.setFontSize(titleSize);
  let titleLines = pdf.splitTextToSize(title, contentWidth);
  while (titleLines.length > 3 && titleSize > 17) {
    titleSize -= 2;
    pdf.setFontSize(titleSize);
    titleLines = pdf.splitTextToSize(title, contentWidth);
  }
  const titleLineHeight = titleSize * 1.15;
  const titleY = 126;
  const jobCodeY = titleY + titleLines.length * titleLineHeight + 16;
  const heroHeight = Math.max(220, jobCodeY + 22);

  pdf.setFillColor(...COLORS.dark);
  pdf.rect(0, 0, pageWidth, heroHeight, "F");
  pdf.setFillColor(...COLORS.brand);
  pdf.rect(0, 0, pageWidth, 7, "F");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(22);
  pdf.setTextColor(...COLORS.white);
  pdf.text("KASA", margin, 54);
  pdf.setTextColor(...COLORS.brand);
  pdf.text("HUB", margin + pdf.getTextWidth("KASA") + 9, 54);
  pdf.setFontSize(10);
  pdf.text("BRIEFING DE CRIAÇÃO", margin, 91);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(titleSize);
  pdf.setTextColor(...COLORS.white);
  pdf.text(titleLines, margin, titleY, { lineHeightFactor: 1.15 });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(...COLORS.sub);
  pdf.text(`JOB ${sanitizePdfText(data.jobCode)}`, margin, jobCodeY);

  if (metadata.length > 0) {
    const metadataTop = heroHeight;
    const cellWidth = pageWidth / 2;
    const cellHeight = 66;
    metadata.forEach(([label, value], index) => {
      const column = index % 2;
      const row = Math.floor(index / 2);
      const x = column * cellWidth;
      const y = metadataTop + row * cellHeight;
      pdf.setFillColor(...COLORS.soft);
      pdf.setDrawColor(...COLORS.border);
      pdf.rect(x, y, cellWidth, cellHeight, "FD");
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(8);
      pdf.setTextColor(...COLORS.muted);
      pdf.text(label.toUpperCase(), x + 24, y + 23);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(11);
      pdf.setTextColor(...COLORS.ink);
      const valueLines = pdf.splitTextToSize(sanitizePdfText(value), cellWidth - 48);
      pdf.text(valueLines.slice(0, 2), x + 24, y + 42, { lineHeightFactor: 1.2 });
    });
    cursorY = metadataTop + Math.ceil(metadata.length / 2) * cellHeight + 36;
  } else {
    cursorY = heroHeight + 36;
  }

  pdf.setFillColor(...COLORS.brand);
  pdf.rect(margin, cursorY, 28, 4, "F");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11);
  pdf.setTextColor(...COLORS.ink);
  pdf.text("DIRECIONAMENTO CRIATIVO", margin + 40, cursorY + 4);
  cursorY += 34;

  if (blocks.length === 0) {
    ensureSpace(76, true);
    pdf.setFillColor(...COLORS.soft);
    pdf.setDrawColor(...COLORS.borderMuted);
    pdf.roundedRect(margin, cursorY, contentWidth, 76, 8, 8, "FD");
    pdf.setFont("helvetica", "italic");
    pdf.setFontSize(11);
    pdf.setTextColor(...COLORS.muted);
    pdf.text("Nenhum briefing foi preenchido para este job.", pageWidth / 2, cursorY + 43, {
      align: "center",
    });
    cursorY += 94;
  } else {
    for (const block of blocks) {
      if (block.kind === "text") drawTextBlock(block);
      if (block.kind === "list") drawListBlock(block);
      if (block.kind === "image") drawImageBlock(block);
    }
  }

  drawFooter();
  pdf.save(fileName);
}
