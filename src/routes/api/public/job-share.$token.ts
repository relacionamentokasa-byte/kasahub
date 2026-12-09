import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  findActiveJobShare,
  JOB_SHARE_MAX_FILE_SIZE,
  signedAttachmentRows,
} from "@/lib/job-share.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const TokenSchema = z.string().min(40).max(100);
const MAX_FILE_NAME_LENGTH = 240;

async function resolveShare(tokenValue: string) {
  const parsedToken = TokenSchema.safeParse(tokenValue);
  if (!parsedToken.success) return { response: Response.json({ error: "not_found" }, { status: 404 }) };

  const share = await findActiveJobShare(parsedToken.data);
  if (!share) return { response: Response.json({ error: "link_expired_or_revoked" }, { status: 410 }) };

  const [{ data: job, error: jobError }, { data: partner }] = await Promise.all([
    supabaseAdmin
      .from("jobs")
      .select("id, title, description, status, due_date, progress_percentage, completed_steps, total_steps, updated_at, project_id, planning_month")
      .eq("id", share.job_id)
      .maybeSingle(),
    share.partner_id
      ? supabaseAdmin.from("partners").select("id, name, photo_url").eq("id", share.partner_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  if (jobError) throw jobError;
  if (!job) return { response: Response.json({ error: "not_found" }, { status: 404 }) };

  const [{ data: checklist, error: checklistError }, attachments] = await Promise.all([
    supabaseAdmin
      .from("job_checklist")
      .select("id, content, done, order_index, partner_id")
      .eq("job_id", share.job_id)
      .order("order_index", { ascending: true }),
    signedAttachmentRows(share.job_id),
  ]);
  if (checklistError) throw checklistError;

  await supabaseAdmin
    .from("job_share_links")
    .update({ last_accessed_at: new Date().toISOString() })
    .eq("id", share.id);

  return {
    share,
    payload: {
      job,
      partner: partner ?? null,
      checklist: checklist ?? [],
      attachments,
      expires_at: share.expires_at,
    },
  };
}

export const Route = createFileRoute("/api/public/job-share/$token")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        try {
          const result = await resolveShare(params.token);
          if (result.response) return result.response;
          return Response.json(result.payload, {
            headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
          });
        } catch (error) {
          console.error("[Public Job Share GET]", error);
          return Response.json({ error: "internal_error" }, { status: 500 });
        }
      },

      POST: async ({ params, request }) => {
        try {
          const result = await resolveShare(params.token);
          if (result.response) return result.response;
          const { share, payload } = result;

          const formData = await request.formData();
          const fileValue = formData.get("file");
          if (!(fileValue instanceof File)) {
            return Response.json({ error: "file_required" }, { status: 400 });
          }
          if (fileValue.size <= 0 || fileValue.size > JOB_SHARE_MAX_FILE_SIZE) {
            return Response.json({ error: "file_too_large", max_bytes: JOB_SHARE_MAX_FILE_SIZE }, { status: 413 });
          }
          if (fileValue.name.length > MAX_FILE_NAME_LENGTH) {
            return Response.json({ error: "file_name_too_long" }, { status: 400 });
          }

          const extension = fileValue.name.includes(".")
            ? fileValue.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "")
            : "bin";
          const safeExtension = extension && extension.length <= 12 ? extension : "bin";
          const path = `${share.job_id}/external/${crypto.randomUUID()}.${safeExtension}`;
          const { error: uploadError } = await supabaseAdmin.storage
            .from("job-attachments")
            .upload(path, fileValue, {
              contentType: fileValue.type || "application/octet-stream",
              upsert: false,
            });
          if (uploadError) {
            console.error("[Public Job Share POST] storage upload failed", uploadError);
            return Response.json({ error: "upload_failed" }, { status: 500 });
          }

          const { data: publicUrlData } = supabaseAdmin.storage
            .from("job-attachments")
            .getPublicUrl(path);
          const { data: attachment, error: attachmentError } = await supabaseAdmin
            .from("job_attachments")
            .insert({
              job_id: payload.job.id,
              file_name: fileValue.name,
              file_url: publicUrlData.publicUrl,
              file_type: fileValue.type || null,
              file_size: fileValue.size,
              share_link_id: share.id,
              uploaded_by_partner_id: share.partner_id,
            })
            .select("*")
            .single();
          if (attachmentError || !attachment) {
            await supabaseAdmin.storage.from("job-attachments").remove([path]);
            return Response.json({ error: "attachment_record_failed" }, { status: 500 });
          }

          const signedAttachments = await signedAttachmentRows(payload.job.id);
          const signedAttachment = signedAttachments.find((item) => item.id === attachment.id);
          return Response.json(signedAttachment ?? attachment, {
            headers: { "Cache-Control": "no-store" },
          });
        } catch (error) {
          console.error("[Public Job Share POST]", error);
          return Response.json({ error: "upload_failed" }, { status: 500 });
        }
      },
      // Designer finaliza a entrega: conclui as etapas dele e avisa a equipe.
      PUT: async ({ params, request }) => {
        try {
          const result = await resolveShare(params.token);
          if (result.response) return result.response;
          const { share, payload } = result;

          const body = (await request.json().catch(() => null)) as { note?: unknown } | null;
          const note = typeof body?.note === "string" ? body.note.trim().slice(0, 1000) : "";

          const deliveredCount = payload.attachments.filter((a) => a.share_link_id === share.id).length;
          if (deliveredCount === 0) {
            return Response.json({ error: "no_delivery_files" }, { status: 400 });
          }

          // Marca como concluídas apenas as etapas atribuídas a este parceiro.
          let completedItems = 0;
          if (share.partner_id) {
            const { data: done, error: doneError } = await supabaseAdmin
              .from("job_checklist")
              .update({ done: true })
              .eq("job_id", share.job_id)
              .eq("partner_id", share.partner_id)
              .eq("done", false)
              .select("id");
            if (doneError) throw doneError;
            completedItems = done?.length ?? 0;
          }

          const { data: jobRow } = await supabaseAdmin
            .from("jobs")
            .select("main_responsible_id, assignee_id")
            .eq("id", share.job_id)
            .maybeSingle();

          const recipients = new Set<string>();
          for (const id of [jobRow?.main_responsible_id, jobRow?.assignee_id, share.created_by]) {
            if (id) recipients.add(id);
          }

          const partnerName = payload.partner?.name ?? "O parceiro";
          const fileLabel = deliveredCount === 1 ? "1 arquivo" : `${deliveredCount} arquivos`;
          const mensagem = `${partnerName} enviou ${fileLabel} em "${payload.job.title}" para revisão.${note ? ` Obs.: ${note}` : ""}`;

          if (recipients.size > 0) {
            const { error: notifyError } = await supabaseAdmin.from("notificacoes").insert(
              [...recipients].map((user_id) => ({
                user_id,
                titulo: "Entrega recebida no job",
                mensagem,
                tipo: "info",
                link: `/jobs?jobId=${share.job_id}`,
              })),
            );
            if (notifyError) console.error("[Public Job Share PUT] notify failed", notifyError);
          }

          return Response.json(
            { ok: true, completed_items: completedItems, notified: recipients.size },
            { headers: { "Cache-Control": "no-store" } },
          );
        } catch (error) {
          console.error("[Public Job Share PUT]", error);
          return Response.json({ error: "complete_failed" }, { status: 500 });
        }
      },
    },
  },
});
