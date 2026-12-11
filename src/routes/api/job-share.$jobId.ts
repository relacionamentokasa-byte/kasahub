import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  createJobShareToken,
  hashJobShareToken,
  requireTeamUser,
} from "@/lib/job-share.server";

const JobIdSchema = z.string().uuid();
const CreateSchema = z.object({
  action: z.literal("create"),
  partner_id: z.string().uuid().nullable().optional(),
  expires_in_days: z.number().int().min(1).max(365).optional(),
});
const RevokeSchema = z.object({
  action: z.literal("revoke"),
  share_id: z.string().uuid(),
});
const BodySchema = z.discriminatedUnion("action", [CreateSchema, RevokeSchema]);

export const Route = createFileRoute("/api/job-share/$jobId")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const user = await requireTeamUser(request);
        if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

        const parsedJobId = JobIdSchema.safeParse(params.jobId);
        if (!parsedJobId.success) {
          return Response.json({ error: "invalid_job_id" }, { status: 400 });
        }

        const { data, error } = await supabaseAdmin
          .from("job_share_links")
          .select("id, job_id, partner_id, expires_at, created_at, last_accessed_at, revoked_at")
          .eq("job_id", parsedJobId.data)
          .is("revoked_at", null)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (error) return Response.json({ error: "db_error" }, { status: 500 });

        return Response.json({
          share: data && new Date(data.expires_at).getTime() > Date.now() ? data : null,
        });
      },

      POST: async ({ params, request }) => {
        const user = await requireTeamUser(request);
        if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

        const parsedJobId = JobIdSchema.safeParse(params.jobId);
        if (!parsedJobId.success) {
          return Response.json({ error: "invalid_job_id" }, { status: 400 });
        }

        let rawBody: unknown;
        try {
          rawBody = await request.json();
        } catch {
          return Response.json({ error: "invalid_body" }, { status: 400 });
        }
        const parsedBody = BodySchema.safeParse(rawBody);
        if (!parsedBody.success) {
          return Response.json({ error: "invalid_body" }, { status: 400 });
        }

        if (parsedBody.data.action === "revoke") {
          const { error } = await supabaseAdmin
            .from("job_share_links")
            .update({ revoked_at: new Date().toISOString() })
            .eq("id", parsedBody.data.share_id)
            .eq("job_id", parsedJobId.data)
            .is("revoked_at", null);
          if (error) return Response.json({ error: "db_error" }, { status: 500 });
          return Response.json({ ok: true });
        }

        const { data: job, error: jobError } = await supabaseAdmin
          .from("jobs")
          .select("id")
          .eq("id", parsedJobId.data)
          .maybeSingle();
        if (jobError) return Response.json({ error: "db_error" }, { status: 500 });
        if (!job) return Response.json({ error: "not_found" }, { status: 404 });

        const partnerId = parsedBody.data.partner_id ?? null;
        if (partnerId) {
          const { data: partner, error: partnerError } = await supabaseAdmin
            .from("partners")
            .select("id, type")
            .eq("id", partnerId)
            .maybeSingle();
          if (partnerError) return Response.json({ error: "db_error" }, { status: 500 });
          if (!partner || partner.type !== "freelancer") {
            return Response.json({ error: "invalid_partner" }, { status: 400 });
          }
        }

        await supabaseAdmin
          .from("job_share_links")
          .update({ revoked_at: new Date().toISOString() })
          .eq("job_id", parsedJobId.data)
          .is("revoked_at", null);

        const token = createJobShareToken();
        const expiresInDays = parsedBody.data.expires_in_days ?? 30;
        const expiresAt = new Date(Date.now() + expiresInDays * 86400000).toISOString();
        const { data: share, error: insertError } = await supabaseAdmin
          .from("job_share_links")
          .insert({
            job_id: parsedJobId.data,
            partner_id: partnerId,
            token_hash: hashJobShareToken(token),
            expires_at: expiresAt,
            created_by: user.id,
          })
          .select("id, job_id, partner_id, expires_at, created_at, last_accessed_at, revoked_at")
          .single();
        if (insertError || !share) {
          return Response.json({ error: "db_error" }, { status: 500 });
        }

        const origin = new URL(request.url).origin;
        return Response.json({
          share: {
            ...share,
            share_url: `${origin}/job-compartilhado/${token}`,
          },
        });
      },
    },
  },
});
