import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { randomBytes, createHash } from "node:crypto";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requireTeamUser } from "@/lib/job-share.server";

const ClientIdSchema = z.string().uuid();
const SlideSchema = z.object({ id: z.string().max(200), url: z.string().url().max(2000), mime_type: z.string().nullable().optional(), thumbnail_url: z.string().url().max(2000).nullable().optional(), kind: z.enum(["image", "video"]).optional() });
const PostSchema = z.object({ id: z.string().max(200), title: z.string().max(500), content_url: z.string().url().max(2000).nullable(), thumbnail_url: z.string().url().max(2000).nullable(), content_type: z.enum(["image", "video", "pdf", "text"]), format: z.enum(["single", "carousel", "story"]), slides: z.array(SlideSchema).max(50), mockupCaption: z.string().max(10000) });
const SaveSchema = z.object({ posts: z.array(PostSchema).max(500) });
const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

export const Route = createFileRoute("/api/mockups/$clientId")({
  server: { handlers: {
    GET: async ({ params, request }) => {
      if (!(await requireTeamUser(request))) return Response.json({ error: "unauthorized" }, { status: 401 });
      const parsed = ClientIdSchema.safeParse(params.clientId);
      if (!parsed.success) return Response.json({ error: "invalid_client_id" }, { status: 400 });
      const { data, error } = await supabaseAdmin.from("mockup_profiles").select("client_id, posts, updated_at, share_expires_at").eq("client_id", parsed.data).maybeSingle();
      if (error) return Response.json({ error: "db_error" }, { status: 500 });
      return Response.json({ profile: data ?? { client_id: parsed.data, posts: [] } }, { headers: { "Cache-Control": "no-store" } });
    },
    PUT: async ({ params, request }) => {
      const user = await requireTeamUser(request);
      if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
      const parsedId = ClientIdSchema.safeParse(params.clientId);
      if (!parsedId.success) return Response.json({ error: "invalid_client_id" }, { status: 400 });
      const body = SaveSchema.safeParse(await request.json().catch(() => null));
      if (!body.success) return Response.json({ error: "invalid_body" }, { status: 400 });
      const { data, error } = await supabaseAdmin.from("mockup_profiles").upsert({ client_id: parsedId.data, posts: body.data.posts, created_by: user.id }, { onConflict: "client_id" }).select("client_id, posts, updated_at, share_expires_at").single();
      if (error) return Response.json({ error: "db_error" }, { status: 500 });
      return Response.json({ profile: data }, { headers: { "Cache-Control": "no-store" } });
    },
    POST: async ({ params, request }) => {
      const user = await requireTeamUser(request);
      if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
      const parsedId = ClientIdSchema.safeParse(params.clientId);
      if (!parsedId.success) return Response.json({ error: "invalid_client_id" }, { status: 400 });
      const token = randomBytes(32).toString("base64url");
      const { data, error } = await supabaseAdmin.from("mockup_profiles").upsert({ client_id: parsedId.data, share_token_hash: tokenHash(token), share_expires_at: new Date(Date.now() + 30 * 86400000).toISOString(), created_by: user.id }, { onConflict: "client_id" }).select("client_id, posts, updated_at, share_expires_at").single();
      if (error) return Response.json({ error: "db_error" }, { status: 500 });
      return Response.json({ profile: data, share_url: `${new URL(request.url).origin}/mockup-compartilhado/${token}` }, { headers: { "Cache-Control": "no-store" } });
    },
  } },
});
