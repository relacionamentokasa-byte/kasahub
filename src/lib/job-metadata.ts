import type { EditorialContentType, SocialNetwork } from "./editorial-api";
import { descriptionToPlainText } from "./job-description";

export const JOB_SOCIAL_NETWORKS = [
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
  { value: "youtube", label: "YouTube" },
  { value: "tiktok", label: "TikTok" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "other", label: "Outra rede" },
] as const satisfies ReadonlyArray<{ value: SocialNetwork; label: string }>;

export const JOB_CONTENT_FORMATS = [
  { value: "feed", label: "Feed" },
  { value: "stories", label: "Stories" },
  { value: "carousel", label: "Carrossel" },
  { value: "reels", label: "Reels" },
  { value: "video", label: "Vídeo" },
  { value: "live", label: "Live" },
  { value: "other", label: "Outro formato" },
] as const;

export type JobContentFormat = (typeof JOB_CONTENT_FORMATS)[number]["value"];

export type JobMetadataValue = {
  socialNetwork: SocialNetwork;
  contentFormat: JobContentFormat;
};

export const DEFAULT_JOB_SOCIAL_NETWORK: SocialNetwork = "other";
export const DEFAULT_JOB_CONTENT_FORMAT: JobContentFormat = "other";

export type JobMetadataEditorialPost = {
  title?: string | null;
  social_network?: string | null;
  content_type?: string | null;
  description?: string | null;
};

export type JobMetadataScript = {
  title?: string | null;
  platform?: string | null;
  content_type?: string | null;
  video_concept?: string | null;
  scenes?: Array<{
    visual?: string | null;
    speech?: string | null;
    production_notes?: string | null;
  }> | null;
};

export type JobMetadataSource = {
  title?: string | null;
  description?: string | null;
  briefing?: string | null;
  job_type?: string | null;
  custom_fields?: unknown;
  checklist?: Array<{ content?: string | null }> | string[] | null;
  editorial_posts?: JobMetadataEditorialPost | JobMetadataEditorialPost[] | null;
  scripts?: JobMetadataScript | JobMetadataScript[] | null;
};

const socialNetworkValues = new Set<string>(JOB_SOCIAL_NETWORKS.map((item) => item.value));
const contentFormatValues = new Set<string>(JOB_CONTENT_FORMATS.map((item) => item.value));

const socialLabels = Object.fromEntries(
  JOB_SOCIAL_NETWORKS.map((item) => [item.value, item.label]),
) as Record<SocialNetwork, string>;
const contentFormatLabels = Object.fromEntries(
  JOB_CONTENT_FORMATS.map((item) => [item.value, item.label]),
) as Record<JobContentFormat, string>;

function getCustomFields(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function normalizeToken(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[\s_-]+/g, "");
}

function asSocialNetwork(value: unknown): SocialNetwork | null {
  const token = normalizeToken(value);
  if (!token) return null;

  const aliases: Record<string, SocialNetwork> = {
    instagram: "instagram",
    facebook: "facebook",
    youtube: "youtube",
    tiktok: "tiktok",
    linkedin: "linkedin",
    other: "other",
    outra: "other",
    outrarede: "other",
  };

  return aliases[token] ?? (socialNetworkValues.has(token) ? (token as SocialNetwork) : null);
}

function asReliableSocialNetwork(value: unknown): SocialNetwork | null {
  const network = asSocialNetwork(value);
  return network === "other" ? null : network;
}

function asReliableContentFormat(value: unknown): JobContentFormat | null {
  const format = asContentFormat(value);
  return format === "other" ? null : format;
}

function reliableContentTypeToFormat(value: unknown): JobContentFormat | null {
  return asReliableContentFormat(contentTypeToFormat(value));
}

function asContentFormat(value: unknown): JobContentFormat | null {
  const token = normalizeToken(value);
  if (!token) return null;

  const aliases: Record<string, JobContentFormat> = {
    feed: "feed",
    static: "feed",
    post: "feed",
    publicacao: "feed",
    publication: "feed",
    story: "stories",
    stories: "stories",
    carousel: "carousel",
    carrossel: "carousel",
    reel: "reels",
    reels: "reels",
    video: "video",
    videos: "video",
    live: "live",
    outro: "other",
    outroformato: "other",
    other: "other",
  };

  return aliases[token] ?? (contentFormatValues.has(token) ? (token as JobContentFormat) : null);
}

function contentTypeToFormat(value: unknown): JobContentFormat | null {
  switch (
    normalizeToken(value) as EditorialContentType | "story" | "youtube" | "video" | "live" | null
  ) {
    case "static":
      return "feed";
    case "carousel":
      return "carousel";
    case "reels":
      return "reels";
    case "story":
      return "stories";
    case "youtube":
    case "video":
      return "video";
    case "live":
      return "live";
    default:
      return asContentFormat(value);
  }
}

function firstRecord<T>(value: T | T[] | null | undefined): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : (value ?? null);
}

function textValues(source: JobMetadataSource): string[] {
  const customFields = getCustomFields(source.custom_fields);
  const checklist = Array.isArray(source.checklist) ? source.checklist : [];
  const checklistText = checklist.map((item) => (typeof item === "string" ? item : item?.content));
  const script = firstRecord(source.scripts);
  const editorialPost = firstRecord(source.editorial_posts);

  return [
    source.title,
    source.description,
    source.briefing,
    customFields.briefing,
    customFields.description,
    customFields.video_concept,
    customFields.content,
    customFields.copy,
    customFields.caption,
    script?.title,
    script?.video_concept,
    ...(script?.scenes ?? []).flatMap((scene) => [
      scene.visual,
      scene.speech,
      scene.production_notes,
    ]),
    editorialPost?.title,
    editorialPost?.description,
    ...checklistText,
  ]
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .map(descriptionToPlainText);
}

function inferTextMetadata(source: JobMetadataSource): Partial<JobMetadataValue> {
  const text = textValues(source).join(" ").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  if (!text) return {};

  const networkMatches = [
    ["instagram", /\b(instagram|insta)\b/],
    ["youtube", /\b(youtube)\b/],
    ["tiktok", /\b(tiktok|tik\s*tok)\b/],
    ["linkedin", /\b(linkedin)\b/],
    ["facebook", /\b(facebook)\b/],
  ] as const;
  const matchedNetworks = networkMatches
    .filter(([, pattern]) => pattern.test(text))
    .map(([network]) => network);

  const socialNetwork = matchedNetworks.length === 1 ? matchedNetworks[0] : undefined;
  let contentFormat: JobContentFormat | undefined;
  if (/\b(carrossel|carousel|slides?|sequencia de cards?)\b/.test(text)) contentFormat = "carousel";
  else if (/\b(stories?|story)\b/.test(text)) contentFormat = "stories";
  else if (/\b(reels?|shorts?|tiktok)\b/.test(text)) contentFormat = "reels";
  else if (/\b(live|lives|ao vivo|transmissao)\b/.test(text)) contentFormat = "live";
  else if (/\b(video|videos|youtube)\b/.test(text)) contentFormat = "video";
  else if (/\b(feed|post|publicacao|estatico|imagem|arte)\b/.test(text)) contentFormat = "feed";

  return { socialNetwork, contentFormat };
}

function resolveMetadataValue(
  explicit: string | null,
  linked: string | null,
  inferred: string | undefined,
  fallback: string,
): string {
  return explicit ?? linked ?? inferred ?? fallback;
}

function firstValue(
  record: Record<string, unknown>,
  keys: string[],
  resolver: (value: unknown) => string | null,
): string | null {
  for (const key of keys) {
    const resolved = resolver(record[key]);
    if (resolved) return resolved;
  }
  return null;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&");
}

function titleHasPrefix(title: string, prefix: string): boolean {
  const labels = prefix.split(" · ").map(escapeRegExp);
  const pattern = labels.join("\\s*(?:·|[-–—|])\\s*");
  return new RegExp(`^${pattern}(?:\\s*(?:—|–|-|:)\\s*|\\s*$)`, "i").test(title);
}

function stripKnownTitlePrefix(title: string): string | null {
  const socialPattern = JOB_SOCIAL_NETWORKS.map((item) => escapeRegExp(item.label)).join("|");
  const formatPattern = JOB_CONTENT_FORMATS.map((item) => escapeRegExp(item.label)).join("|");
  const prefixPattern = new RegExp(
    `^\\s*(?:${socialPattern})\\s*(?:·|[-–—|:])\\s*(?:${formatPattern})\\s*(?:[—–:-]\\s*)?`,
    "i",
  );
  const match = title.match(prefixPattern);
  return match ? title.slice(match[0].length).trim() : null;
}

function getTitleMetadata(title: string | null | undefined): Partial<JobMetadataValue> {
  const value = title?.trim() ?? "";
  if (!value) return {};

  const socialPattern = JOB_SOCIAL_NETWORKS.map((item) => escapeRegExp(item.label)).join("|");
  const formatPattern = JOB_CONTENT_FORMATS.map((item) => escapeRegExp(item.label)).join("|");
  const twoPartPrefix = new RegExp(
    `^\\s*(${socialPattern})\\s*(?:·|[-–—|:])\\s*(${formatPattern})(?:\\s*(?:—|–|-|:)\\s*|\\s*$)`,
    "i",
  );
  const match = value.match(twoPartPrefix);

  if (match) {
    return {
      socialNetwork: asSocialNetwork(match[1]) ?? undefined,
      contentFormat: asContentFormat(match[2]) ?? undefined,
    };
  }

  const singlePartPrefix = new RegExp(
    `^\\s*(${socialPattern}|${formatPattern})\\s*(?:—|–|-|:)\\s*`,
    "i",
  );
  const singleMatch = value.match(singlePartPrefix);
  if (!singleMatch) return {};

  return {
    socialNetwork: asSocialNetwork(singleMatch[1]) ?? undefined,
    contentFormat: asContentFormat(singleMatch[1]) ?? undefined,
  };
}

export function getSocialNetworkLabel(value: SocialNetwork): string {
  return socialLabels[value];
}

export function getJobContentFormatLabel(value: JobContentFormat): string {
  return contentFormatLabels[value];
}

export function buildJobTitle({
  socialNetwork,
  contentFormat,
  complement,
}: {
  socialNetwork?: SocialNetwork | null;
  contentFormat?: JobContentFormat | null;
  complement?: string | null;
}): string {
  const prefix = [
    socialNetwork ? getSocialNetworkLabel(socialNetwork) : null,
    contentFormat ? getJobContentFormatLabel(contentFormat) : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const cleanComplement = complement?.trim() ?? "";

  if (!prefix) return cleanComplement;
  return cleanComplement ? `${prefix} — ${cleanComplement}` : prefix;
}

export function getJobContentMetadata(source: JobMetadataSource): JobMetadataValue {
  const customFields = getCustomFields(source.custom_fields);
  const editorialPost = firstRecord(source.editorial_posts);
  const script = firstRecord(source.scripts);
  const titleMetadata = getTitleMetadata(source.title);
  const inferredMetadata = inferTextMetadata(source);

  const manualSocialNetwork =
    customFields.social_network_manual === true
      ? asSocialNetwork(customFields.social_network)
      : null;
  const manualContentFormat =
    customFields.content_format_manual === true
      ? asContentFormat(customFields.content_format)
      : null;
  const reliableCustomSocialNetwork = firstValue(
    customFields,
    ["social_network", "socialNetwork", "network", "platform"],
    asReliableSocialNetwork,
  );
  const reliableCustomContentFormat = firstValue(
    customFields,
    ["content_format", "contentFormat", "format", "content_type", "contentType"],
    reliableContentTypeToFormat,
  );

  return {
    socialNetwork: resolveMetadataValue(
      manualSocialNetwork ?? reliableCustomSocialNetwork,
      asReliableSocialNetwork(editorialPost?.social_network) ??
        asReliableSocialNetwork(script?.platform) ??
        asReliableSocialNetwork((source as Record<string, unknown>).social_network) ??
        asReliableSocialNetwork((source as Record<string, unknown>).platform) ??
        asReliableSocialNetwork(titleMetadata.socialNetwork) ??
        null,
      inferredMetadata.socialNetwork,
      DEFAULT_JOB_SOCIAL_NETWORK,
    ) as SocialNetwork,
    contentFormat: resolveMetadataValue(
      manualContentFormat ?? reliableCustomContentFormat,
      reliableContentTypeToFormat(editorialPost?.content_type) ??
        reliableContentTypeToFormat(script?.content_type) ??
        reliableContentTypeToFormat((source as Record<string, unknown>).content_type) ??
        asReliableContentFormat(source.job_type) ??
        asReliableContentFormat(customFields.delivery_category) ??
        asReliableContentFormat(customFields.job_type) ??
        asReliableContentFormat(titleMetadata.contentFormat) ??
        null,
      inferredMetadata.contentFormat,
      DEFAULT_JOB_CONTENT_FORMAT,
    ) as JobContentFormat,
  };
}

export function getJobTitleComplement(source: JobMetadataSource): string {
  const customFields = getCustomFields(source.custom_fields);
  const storedComplement = customFields.title_complement;
  if (typeof storedComplement === "string" && storedComplement.trim()) {
    return storedComplement.trim();
  }

  const title = source.title?.trim() ?? "";
  if (!title) return "";

  const metadata = getJobContentMetadata(source);
  const prefix = buildJobTitle({
    socialNetwork: metadata.socialNetwork,
    contentFormat: metadata.contentFormat,
  });

  if (titleHasPrefix(title, prefix)) {
    const prefixPattern = prefix.split(" · ").map(escapeRegExp).join("\\s*(?:·|[-–—|])\\s*");
    return title
      .replace(new RegExp(`^${prefixPattern}\\s*`, "i"), "")
      .replace(/^[-–—:]\s*/, "")
      .trim();
  }

  return stripKnownTitlePrefix(title) ?? title;
}

export function normalizeJobTitle(source: JobMetadataSource): string {
  const metadata = getJobContentMetadata(source);
  return buildJobTitle({
    socialNetwork: metadata.socialNetwork,
    contentFormat: metadata.contentFormat,
    complement: getJobTitleComplement(source),
  });
}

export function getJobDisplayTitle(source: JobMetadataSource): string {
  return normalizeJobTitle(source);
}

export function mergeJobMetadata(
  customFields: unknown,
  metadata: {
    socialNetwork?: SocialNetwork | null;
    contentFormat?: JobContentFormat | null;
    titleComplement?: string | null;
    socialNetworkManual?: boolean;
    contentFormatManual?: boolean;
  },
): Record<string, unknown> {
  const merged = { ...getCustomFields(customFields) };

  merged.social_network = metadata.socialNetwork ?? DEFAULT_JOB_SOCIAL_NETWORK;
  merged.content_format = metadata.contentFormat ?? DEFAULT_JOB_CONTENT_FORMAT;

  if (metadata.socialNetworkManual !== undefined) {
    merged.social_network_manual = metadata.socialNetworkManual;
  }
  if (metadata.contentFormatManual !== undefined) {
    merged.content_format_manual = metadata.contentFormatManual;
  }

  if (metadata.titleComplement?.trim()) {
    merged.title_complement = metadata.titleComplement.trim();
  } else {
    delete merged.title_complement;
  }

  return merged;
}
