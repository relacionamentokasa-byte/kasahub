import DOMPurify from "isomorphic-dompurify";

const allowedTags = [
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "ul",
  "ol",
  "li",
  "h1",
  "h2",
  "h3",
  "img",
];

function isSafeImageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const configuredUrl =
      import.meta.env.VITE_SUPABASE_URL ||
      (typeof process !== "undefined" ? process.env.SUPABASE_URL : undefined);
    if (!configuredUrl) return false;

    const storageUrl = new URL(configuredUrl);
    const isAllowedProtocol =
      url.protocol === "https:" ||
      (url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname));

    return (
      isAllowedProtocol &&
      url.origin === storageUrl.origin &&
      /^\/storage\/v1\/object\/(?:sign|public)\/public-assets\//.test(url.pathname)
    );
  } catch {
    return false;
  }
}

export function sanitizeJobDescription(value: string): string {
  const sanitized = DOMPurify.sanitize(value, {
    ALLOWED_TAGS: allowedTags,
    ALLOWED_ATTR: ["src", "alt"],
  });

  return sanitized.replace(/<img\b[^>]*>/gi, (tag) => {
    const srcMatch = tag.match(/\bsrc=(?:"([^"]*)"|'([^']*)')/i);
    const src = srcMatch?.[1] ?? srcMatch?.[2] ?? "";
    return isSafeImageUrl(src) ? tag : "";
  });
}

export function descriptionToPlainText(value: string | null | undefined): string {
  if (!value) return "";
  if (!/<[a-z][\s\S]*>/i.test(value)) return value;

  const sanitized = sanitizeJobDescription(value)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>|<\/h[1-3]>|<\/li>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "");

  return sanitized
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#039;/gi, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
