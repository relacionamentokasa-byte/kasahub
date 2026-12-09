import { supabase } from "@/integrations/supabase/client";

export type JobUploadProgress = {
  loaded: number;
  total: number;
  percent: number;
};

export type JobShare = {
  id: string;
  job_id: string;
  partner_id: string | null;
  expires_at: string;
  created_at: string;
  last_accessed_at: string | null;
  share_url?: string;
};

export type JobShareAttachment = {
  id: string;
  job_id: string;
  file_name: string;
  file_url: string;
  file_type: string | null;
  file_size: number | null;
  created_at: string;
  share_link_id: string | null;
  uploaded_by_partner_id: string | null;
};

function parseXhrError(xhr: XMLHttpRequest) {
  try {
    const body = JSON.parse(xhr.responseText) as { error?: string; message?: string };
    return body.message || body.error || `Erro no upload (${xhr.status})`;
  } catch {
    return `Erro no upload (${xhr.status || "rede"})`;
  }
}

export function uploadSupabaseFileWithProgress(
  bucket: string,
  path: string,
  file: File,
  onProgress?: (progress: JobUploadProgress) => void,
) {
  return new Promise<void>(async (resolve, reject) => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
    const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

    if (!session?.access_token || !supabaseUrl || !publishableKey) {
      reject(new Error("Sessão do usuário indisponível para enviar o arquivo."));
      return;
    }

    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${supabaseUrl}/storage/v1/object/${bucket}/${encodedPath}`);
    xhr.setRequestHeader("apikey", publishableKey);
    xhr.setRequestHeader("Authorization", `Bearer ${session.access_token}`);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      onProgress?.({
        loaded: event.loaded,
        total: event.total,
        percent: Math.round((event.loaded / event.total) * 100),
      });
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.({ loaded: file.size, total: file.size, percent: 100 });
        resolve();
        return;
      }
      reject(new Error(parseXhrError(xhr)));
    };
    xhr.onerror = () => reject(new Error("Não foi possível enviar o arquivo."));
    xhr.onabort = () => reject(new Error("Upload cancelado."));
    xhr.send(file);
  });
}

export function uploadPublicJobAttachmentWithProgress(
  token: string,
  file: File,
  onProgress?: (progress: JobUploadProgress) => void,
) {
  return new Promise<JobShareAttachment>(async (resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file, file.name);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/public/job-share/${encodeURIComponent(token)}`);
    xhr.setRequestHeader("Accept", "application/json");

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      onProgress?.({
        loaded: event.loaded,
        total: event.total,
        percent: Math.round((event.loaded / event.total) * 100),
      });
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          onProgress?.({ loaded: file.size, total: file.size, percent: 100 });
          resolve(JSON.parse(xhr.responseText) as JobShareAttachment);
        } catch {
          reject(new Error("O servidor enviou uma resposta inválida."));
        }
        return;
      }
      reject(new Error(parseXhrError(xhr)));
    };
    xhr.onerror = () => reject(new Error("Não foi possível enviar o arquivo."));
    xhr.onabort = () => reject(new Error("Upload cancelado."));
    xhr.send(formData);
  });
}

export async function authenticatedJobShareRequest(
  input: RequestInfo | URL,
  init: RequestInit = {},
) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error("Sessão do usuário indisponível.");
  }

  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${session.access_token}`);
  headers.set("Content-Type", "application/json");
  return fetch(input, { ...init, headers });
}
