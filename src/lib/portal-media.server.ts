import { supabaseAdmin } from "@/integrations/supabase/client.server";

/** Only call after resolving the client and selecting their portal items. */
export async function refreshPortalMedia(items: any[]) {
  const origin = new URL(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL!).origin;
  const pending = new Map<string, Promise<string>>();
  const refresh = (value: string | null | undefined): Promise<string | null | undefined> => {
    if (!value) return Promise.resolve(value);
    if (pending.has(value)) return pending.get(value)!;
    const task = (async () => {
      try {
        const url = new URL(value);
        if (url.origin !== origin) return value;
        const match = url.pathname.match(/^\/storage\/v1\/object\/(?:sign|public)\/([^/]+)\/(.+)$/);
        if (!match) return value;
        const { data, error } = await supabaseAdmin.storage
          .from(decodeURIComponent(match[1]))
          .createSignedUrl(decodeURIComponent(match[2]), 60 * 60 * 24);
        return !error && data?.signedUrl ? data.signedUrl : value;
      } catch {
        return value;
      }
    })();
    pending.set(value, task);
    return task;
  };
  return Promise.all(items.map(async (item) => ({
    ...item,
    content_url: await refresh(item.content_url),
    thumbnail_url: await refresh(item.thumbnail_url),
    slides: await Promise.all((Array.isArray(item.slides) ? item.slides : []).map(async (slide: any) => ({
      ...slide,
      url: await refresh(slide.url),
      thumbnail_url: await refresh(slide.thumbnail_url),
    }))),
  })));
}
