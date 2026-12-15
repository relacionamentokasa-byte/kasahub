import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const ACCOUNT = "relacionamentokasa@gmail.com";
const SCOPES = "https://www.googleapis.com/auth/calendar";

async function sign(value: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const Route = createFileRoute("/api/integrations/google-calendar/authorize")({
  server: { handlers: { GET: async ({ request }) => {
    const auth = request.headers.get("Authorization");
    if (!auth) return new Response("Não autenticado", { status: 401 });
    const { data: { user } } = await supabaseAdmin.auth.getUser(auth.replace(/^Bearer\s+/i, ""));
    if (!user || user.email?.toLowerCase() !== ACCOUNT) return new Response("Apenas a conta central pode autorizar o calendário", { status: 403 });
    const clientId = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || `${new URL(request.url).origin}/api/integrations/google-calendar/callback`;
    const secret = process.env.GOOGLE_OAUTH_STATE_SECRET || process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !secret) return new Response("OAuth Google não configurado", { status: 500 });
    const stateValue = `${user.id}.${Date.now()}`;
    const state = `${stateValue}.${await sign(stateValue, secret)}`;
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", SCOPES);
    url.searchParams.set("access_type", "offline");
    url.searchParams.set("prompt", "consent");
    url.searchParams.set("state", state);
    return Response.redirect(url.toString(), 302);
  } } },
});
