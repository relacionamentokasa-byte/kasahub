import { createFileRoute } from "@tanstack/react-router";
import { createHash } from "node:crypto";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export const Route = createFileRoute("/api/public/mockup-share/$token")({
  server: { handlers: {
    GET: async ({ params }) => {
      const { data, error } = await (supabaseAdmin as any)
        .from("mockup_profiles")
        .select("client_id, posts, share_expires_at, clients(name, company, logo_url)")
        .eq("share_token_hash", hashToken(params.token))
        .gt("share_expires_at", new Date().toISOString())
        .maybeSingle();
      if (error) return Response.json({ error: "db_error" }, { status: 500 });
      if (!data) return Response.json({ error: "link_expired" }, { status: 410 });
      return Response.json({ profile: { client_id: data.client_id, posts: data.posts ?? [], client: data.clients ?? null }, expires_at: data.share_expires_at });
    },
  } },
});
