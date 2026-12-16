import { createFileRoute } from "@tanstack/react-router";
import { createHash } from "node:crypto";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export const Route = createFileRoute("/api/public/mockup-share/$token")({
  server: { handlers: {
    GET: async ({ params }) => {
      if (!z.string().regex(/^[A-Za-z0-9_-]{43}$/).safeParse(params.token).success) {
        return Response.json({ error: "link_expired" }, { status: 410, headers: { "Cache-Control": "no-store" } });
      }
      const { data, error } = await supabaseAdmin
        .from("mockup_profiles")
        .select("client_id, posts, share_expires_at, clients(name, company, logo_url)")
        .eq("share_token_hash", hashToken(params.token))
        .gt("share_expires_at", new Date().toISOString())
        .maybeSingle();
      if (error) return Response.json({ error: "db_error" }, { status: 500 });
      if (!data) return Response.json({ error: "link_expired" }, { status: 410 });
      try {
        const { resolveMockupMedia } = await import("@/lib/mockup-media.server");
        const media = await resolveMockupMedia(data.client_id, data.posts, data.clients?.logo_url ?? null, data.share_expires_at ?? "");
        return Response.json({ profile: { client_id: data.client_id, posts: media.posts, client: data.clients ? { ...data.clients, logo_url: media.logo_url } : null }, expires_at: data.share_expires_at }, { headers: { "Cache-Control": "no-store" } });
      } catch {
        return Response.json({ error: "media_error" }, { status: 500, headers: { "Cache-Control": "no-store" } });
      }
    },
  } },
});
