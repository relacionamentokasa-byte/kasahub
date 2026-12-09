import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

// Cache global: URL pública -> signed URL (válida 7 dias)
const cache = new Map<string, { url: string; expires: number }>();
const STORE_KEY = "kasa-signed-urls-v1";

/**
 * Persiste as URLs assinadas entre recarregamentos: mesma URL = navegador
 * reaproveita a imagem do cache em disco em vez de baixar de novo.
 */
function loadPersisted() {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return;
    const now = Date.now();
    const entries = JSON.parse(raw) as Array<[string, { url: string; expires: number }]>;
    for (const [k, v] of entries) if (v.expires > now) cache.set(k, v);
  } catch {
    /* armazenamento indisponível: segue só com memória */
  }
}
let persistTimer: ReturnType<typeof setTimeout> | null = null;
function persist() {
  if (typeof window === "undefined" || persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    try {
      const entries = Array.from(cache.entries()).slice(-1500);
      window.localStorage.setItem(STORE_KEY, JSON.stringify(entries));
    } catch {
      /* cota cheia: ignora */
    }
  }, 500);
}
loadPersisted();

export interface StorageUrlOptions {
  /** Largura da prévia (px). Gera versão leve só para exibição; o original fica intacto. */
  width?: number;
  quality?: number;
}

function cacheKey(url: string, opts?: StorageUrlOptions) {
  return opts?.width ? `${url}#w=${opts.width}&q=${opts.quality ?? 85}` : url;
}
const inflight = new Map<string, Promise<string | null>>();

const SIGN_TTL_SEC = 60 * 60 * 24 * 7; // 7 dias
const CACHE_TTL_MS = (SIGN_TTL_SEC - 3600) * 1000; // renova 1h antes de expirar

/**
 * Parseia uma URL do Supabase Storage (pública ou assinada) nos formatos:
 *   - https://<proj>.supabase.co/storage/v1/object/public/<bucket>/<path>
 *   - https://<proj>.supabase.co/storage/v1/object/sign/<bucket>/<path>?token=...
 * e retorna { bucket, path }. Retorna null se não bater.
 */
function parseStorageUrl(url: string): { bucket: string; path: string } | null {
  if (!url) return null;
  const m = url.match(/\/storage\/v1\/object\/(?:public|sign)\/([^/]+)\/(.+?)(?:\?|$)/);
  if (!m) return null;
  return { bucket: decodeURIComponent(m[1]), path: decodeURIComponent(m[2]) };
}

async function resolve(url: string, opts?: StorageUrlOptions): Promise<string | null> {
  const key = cacheKey(url, opts);
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) return cached.url;
  const pending = inflight.get(key);
  if (pending) return pending;

  const parsed = parseStorageUrl(url);
  if (!parsed) return url; // não é storage supabase — usa direto

  const promise = (async () => {
    const { data, error } = await supabase.storage
      .from(parsed.bucket)
      .createSignedUrl(
        parsed.path,
        SIGN_TTL_SEC,
        opts?.width
          ? { transform: { width: opts.width, quality: opts.quality ?? 85, resize: "contain" } }
          : undefined,
      );
    if (error || !data?.signedUrl) {
      // fallback: retorna a URL original
      return url;
    }
    cache.set(key, { url: data.signedUrl, expires: Date.now() + CACHE_TTL_MS });
    persist();
    return data.signedUrl;
  })();

  inflight.set(key, promise);
  try {
    return await promise;
  } finally {
    inflight.delete(key);
  }
}

/**
 * Versão imperativa (fora de React) — útil para exportação de PDF, etc.
 */
export async function resolveStorageUrl(url: string | null | undefined): Promise<string | null> {
  if (!url) return null;
  return resolve(url);
}

/**
 * Resolve uma URL pública do Supabase Storage para uma signed URL
 * (necessário quando o bucket está privado).
 * Retorna a URL resolvida ou null enquanto carrega.
 */
export function useStorageUrl(
  url: string | null | undefined,
  opts?: StorageUrlOptions,
): string | null {
  const width = opts?.width;
  const quality = opts?.quality;
  const [resolved, setResolved] = useState<string | null>(() => {
    if (!url) return null;
    const c = cache.get(cacheKey(url, opts));
    if (c && c.expires > Date.now()) return c.url;
    if (!parseStorageUrl(url)) return url;
    return null;
  });

  useEffect(() => {
    if (!url) {
      setResolved(null);
      return;
    }
    let alive = true;
    const o: StorageUrlOptions = {};
    if (width) o.width = width;
    if (quality) o.quality = quality;
    resolve(url, width ? o : undefined).then((u) => {
      if (alive) setResolved(u);
    });
    return () => {
      alive = false;
    };
  }, [url, width, quality]);

  return resolved;
}
