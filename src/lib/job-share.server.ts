import { createHash, randomBytes } from "node:crypto";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const JOB_SHARE_MAX_FILE_SIZE = 100 * 1024 * 1024;

export function createJobShareToken() {
  return randomBytes(32).toString("base64url");
}

export function hashJobShareToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function requireTeamUser(request: Request) {
  const authorization = request.headers.get("authorization");
  const accessToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) return null;

  const {
    data: { user },
    error,
  } = await supabaseAdmin.auth.getUser(accessToken);
  if (error || !user) return null;

  const { data: isTeamMember, error: roleError } = await supabaseAdmin.rpc(
    "is_team_member",
    { _user_id: user.id },
  );
  if (roleError || !isTeamMember) return null;

  return user;
}

export async function findActiveJobShare(token: string) {
  const tokenHash = hashJobShareToken(token);
  const { data, error } = await supabaseAdmin
    .from("job_share_links")
    .select("*")
    .eq("token_hash", tokenHash)
    .is("revoked_at", null)
    .maybeSingle();

  if (error) throw error;
  if (!data || new Date(data.expires_at).getTime() <= Date.now()) return null;

  return data;
}

export function storagePathFromUrl(fileUrl: string) {
  const marker = "/job-attachments/";
  const path = fileUrl.split(marker)[1]?.split("?")[0];
  if (!path || path.includes("..") || path.startsWith("/")) return null;
  return path;
}

export async function signedAttachmentRows(jobId: string) {
  const { data, error } = await supabaseAdmin
    .from("job_attachments")
    .select("*")
    .eq("job_id", jobId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  if (!data?.length) return [];

  const paths = data
    .map((attachment) => storagePathFromUrl(attachment.file_url))
    .filter((path): path is string => !!path);
  if (!paths.length) return data;

  const { data: signedUrls, error: signError } = await supabaseAdmin.storage
    .from("job-attachments")
    .createSignedUrls(paths, 3600);
  if (signError) throw signError;

  const urlMap = new Map(
    (signedUrls ?? []).map((item) => [item.path, item.signedUrl]),
  );

  return data.map((attachment) => {
    const path = storagePathFromUrl(attachment.file_url);
    return {
      ...attachment,
      file_url: (path && urlMap.get(path)) || attachment.file_url,
    };
  });
}
