import { supabase } from "@/integrations/supabase/client";

export const MAX_BRIEFING_IMAGE_SIZE = 5 * 1024 * 1024;

const allowedImageTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export function validateBriefingImage(file: File) {
  if (!allowedImageTypes.has(file.type)) {
    throw new Error("Use uma imagem JPG, PNG, WebP ou GIF.");
  }

  if (file.size > MAX_BRIEFING_IMAGE_SIZE) {
    throw new Error("A imagem deve ter no máximo 5 MB.");
  }
}

export async function uploadBriefingImage(file: File): Promise<string> {
  validateBriefingImage(file);

  const extensionByType: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
  };
  const path = `briefings/${crypto.randomUUID()}.${extensionByType[file.type]}`;

  const { error: uploadError } = await supabase.storage
    .from("public-assets")
    .upload(path, file, {
      cacheControl: "31536000",
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { data, error: signedUrlError } = await supabase.storage
    .from("public-assets")
    .createSignedUrl(path, 60 * 60 * 24 * 365 * 10);

  if (signedUrlError) throw signedUrlError;
  if (!data.signedUrl) throw new Error("Não foi possível gerar o link da imagem.");

  return data.signedUrl;
}
