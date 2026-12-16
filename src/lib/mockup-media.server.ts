import type { Json } from "@/integrations/supabase/types";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

type ObjectValue = { [key: string]: Json | undefined };
const objectValue = (value: Json): ObjectValue | null => value && typeof value === "object" && !Array.isArray(value) ? value : null;

export function storageIdentity(raw: string): { bucket: string; path: string; key: string } | null {
  try {
    const url = new URL(raw);
    const match = url.pathname.match(/^\/storage\/v1\/object\/(?:public|sign)\/([^/]+)\/(.+)$/);
    if (!match?.[1] || !match[2]) return null;
    const bucket = decodeURIComponent(match[1]);
    const path = decodeURIComponent(match[2]);
    if (path.split("/").some(part => part === ".." || part === ".")) return null;
    return { bucket, path, key: `${url.origin}/${bucket}/${path}` };
  } catch { return null; }
}

// Called only after the share token has been validated. Sign only files belonging
// to this client, never arbitrary paths supplied in the stored JSON.
export async function resolveMockupMedia(clientId: string, posts: Json, logo: string | null, expiresAt: string) {
  const [jobs, approvals] = await Promise.all([
    supabaseAdmin.from("jobs").select("job_attachments(file_url)").eq("client_id", clientId),
    supabaseAdmin.from("approval_items").select("content_url, thumbnail_url, slides").eq("client_id", clientId),
  ]);
  if (jobs.error || approvals.error) throw new Error("Unable to verify mockup media");
  const allowed = new Set<string>();
  const allow = (value: unknown) => { if (typeof value === "string") { const file = storageIdentity(value); if (file) allowed.add(file.key); } };
  allow(logo);
  for (const job of jobs.data ?? []) for (const file of job.job_attachments) allow(file.file_url);
  for (const item of approvals.data ?? []) {
    allow(item.content_url); allow(item.thumbnail_url);
    if (Array.isArray(item.slides)) for (const slide of item.slides) {
      const obj = objectValue(slide); allow(obj?.["url"]); allow(obj?.["thumbnail_url"]);
    }
  }
  const ttl = Math.max(1, Math.min(3600, Math.floor((Date.parse(expiresAt) - Date.now()) / 1000)));
  const pending = new Map<string, Promise<string | null>>();
  const resolve = async (value: Json | undefined): Promise<Json> => {
    if (typeof value !== "string") return null;
    const file = storageIdentity(value);
    if (!file) return value;
    if (!allowed.has(file.key)) return null;
    if (!pending.has(file.key)) pending.set(file.key, (async () => {
      const { data, error } = await supabaseAdmin.storage.from(file.bucket).createSignedUrl(file.path, ttl);
      return error ? null : data?.signedUrl ?? null;
    })());
    return await pending.get(file.key) ?? null;
  };
  const resolvedPosts = await Promise.all((Array.isArray(posts) ? posts : []).map(async value => {
    const post = objectValue(value);
    if (!post) return null;
    const slides = await Promise.all((Array.isArray(post["slides"]) ? post["slides"] : []).map(async value => {
      const slide = objectValue(value);
      return slide ? { ...slide, url: await resolve(slide["url"]), thumbnail_url: await resolve(slide["thumbnail_url"]) } : null;
    }));
    return { ...post, content_url: await resolve(post["content_url"]), thumbnail_url: await resolve(post["thumbnail_url"]), slides };
  }));
  return { posts: resolvedPosts, logo_url: await resolve(logo) };
}