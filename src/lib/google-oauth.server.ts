// Server-only helpers for the central Google Calendar OAuth credentials.
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const GOOGLE_REDIRECT_URI =
  "https://kasahub.lovable.app/api/integrations/google-calendar/callback";
export const GOOGLE_SCOPES = [
  "openid",
  "email",
  "https://www.googleapis.com/auth/calendar",
].join(" ");

function clientCreds() {
  const id = process.env.GOOGLE_OAUTH_CLIENT_ID;
  const secret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
  if (!id || !secret) throw new Error("Credenciais OAuth do Google não configuradas");
  return { id, secret };
}

export async function buildGoogleAuthUrl(): Promise<string> {
  const { id } = clientCreds();
  const state = crypto.randomUUID() + crypto.randomUUID();
  const { error } = await supabaseAdmin.from("google_oauth_credentials").upsert({
    id: "central",
    oauth_state: state,
    oauth_state_expires_at: new Date(Date.now() + 10 * 60_000).toISOString(),
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", id);
  url.searchParams.set("redirect_uri", GOOGLE_REDIRECT_URI);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", GOOGLE_SCOPES);
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("state", state);
  return url.toString();
}

export async function completeGoogleOAuth(code: string, state: string): Promise<string | null> {
  const { data: row } = await supabaseAdmin
    .from("google_oauth_credentials").select("*").eq("id", "central").maybeSingle();
  if (!row?.oauth_state || row.oauth_state !== state ||
      !row.oauth_state_expires_at || new Date(row.oauth_state_expires_at) < new Date()) {
    throw new Error("Autorização expirada ou inválida. Tente novamente.");
  }
  const { id, secret } = clientCreds();
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code, client_id: id, client_secret: secret,
      redirect_uri: GOOGLE_REDIRECT_URI, grant_type: "authorization_code",
    }),
  });
  const tok = (await res.json().catch(() => ({}))) as {
    access_token?: string; refresh_token?: string; expires_in?: number; id_token?: string; error_description?: string;
  };
  if (!res.ok || !tok.access_token) {
    console.error(`Google token exchange failed [${res.status}]`, tok.error_description);
    throw new Error("O Google recusou a autorização.");
  }
  let email: string | null = null;
  if (tok.id_token) {
    try {
      const payload = JSON.parse(Buffer.from(tok.id_token.split(".")[1]!, "base64url").toString());
      email = typeof payload.email === "string" ? payload.email : null;
    } catch { /* ignore */ }
  }
  const { error } = await supabaseAdmin.from("google_oauth_credentials").update({
    account_email: email,
    access_token: tok.access_token,
    access_token_expires_at: new Date(Date.now() + (tok.expires_in ?? 3600) * 1000).toISOString(),
    ...(tok.refresh_token ? { refresh_token: tok.refresh_token } : {}),
    oauth_state: null,
    oauth_state_expires_at: null,
    updated_at: new Date().toISOString(),
  }).eq("id", "central");
  if (error) throw new Error(error.message);
  return email;
}

/** Returns a valid access token for the central calendar, or null when not authorized. */
export async function getCentralGoogleAccessToken(): Promise<string | null> {
  const { data: row } = await supabaseAdmin
    .from("google_oauth_credentials").select("*").eq("id", "central").maybeSingle();
  if (!row?.refresh_token) return null;
  if (row.access_token && row.access_token_expires_at &&
      new Date(row.access_token_expires_at).getTime() > Date.now() + 60_000) {
    return row.access_token;
  }
  const { id, secret } = clientCreds();
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: id, client_secret: secret,
      refresh_token: row.refresh_token, grant_type: "refresh_token",
    }),
  });
  const tok = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number };
  if (!res.ok || !tok.access_token) {
    console.error(`Google token refresh failed [${res.status}]`);
    throw new Error("A autorização do Google expirou. Reconecte a agenda central.");
  }
  await supabaseAdmin.from("google_oauth_credentials").update({
    access_token: tok.access_token,
    access_token_expires_at: new Date(Date.now() + (tok.expires_in ?? 3600) * 1000).toISOString(),
    updated_at: new Date().toISOString(),
  }).eq("id", "central");
  return tok.access_token;
}

export async function getCentralGoogleStatus() {
  const { data } = await supabaseAdmin
    .from("google_oauth_credentials").select("account_email, refresh_token").eq("id", "central").maybeSingle();
  return { connected: !!data?.refresh_token, email: data?.account_email ?? null };
}
