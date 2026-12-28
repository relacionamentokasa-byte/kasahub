import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

import {
  getJobContentMetadata,
  getJobTitleComplement,
  normalizeJobTitle,
  mergeJobMetadata,
} from "./job-metadata";
import { handleMentions, notify } from "./notifications-api";

export type Client = Database["public"]["Tables"]["clients"]["Row"];
export type Project = Database["public"]["Tables"]["projects"]["Row"];
export type JobStage = Database["public"]["Tables"]["job_stages"]["Row"];
export type Job = Database["public"]["Tables"]["jobs"]["Row"];
export type JobChecklist = Database["public"]["Tables"]["job_checklist"]["Row"];

// ---------- Clients ----------
export async function fetchClients(): Promise<Client[]> {
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .order("company", { ascending: true })
    .order("name", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function fetchClient(id: string): Promise<Client> {
  const { data, error } = await supabase.from("clients").select("*").eq("id", id).single();
  if (error) throw error;
  return data;
}

export async function createClient(input: Database["public"]["Tables"]["clients"]["Insert"]) {
  const { data: u } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("clients")
    .insert({ ...input, owner_id: u.user?.id ?? null })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateClient(
  id: string,
  patch: Database["public"]["Tables"]["clients"]["Update"],
) {
  const { data, error } = await supabase
    .from("clients")
    .update(patch)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;

  await logAudit("update", "client", id, null, patch);
  return data;
}

export async function deleteClient(id: string) {
  const { error } = await supabase.from("clients").delete().eq("id", id);
  if (error) throw error;
  await logAudit("delete", "client", id, null, null);
}

// ---------- Projects ----------
export type ProjectWithDetails = Project & {
  clients: { name: string | null; company: string | null } | null;
  contracts: { end_date: string | null } | null;
};

export async function fetchProjects(
  filters: {
    clientId?: string;
    status?: string;
    type?: string;
    contractId?: string;
    search?: string;
  } = {},
): Promise<ProjectWithDetails[]> {
  let q = supabase
    .from("projects")
    .select("*, clients(name, company), contracts(end_date)")
    .order("created_at", { ascending: false });

  if (filters.clientId && filters.clientId !== "all") q = q.eq("client_id", filters.clientId);
  if (filters.status && filters.status !== "all") q = q.eq("status", filters.status);
  if (filters.type && filters.type !== "all") q = q.eq("type", filters.type);
  if (filters.contractId && filters.contractId !== "all")
    q = q.eq("contract_id", filters.contractId);

  if (filters.search) {
    q = q.ilike("name", `%${filters.search}%`);
  }

  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as unknown as ProjectWithDetails[];
}

export async function fetchProject(id: string): Promise<Project> {
  const { data, error } = await supabase.from("projects").select("*").eq("id", id).single();
  if (error) throw error;
  return data;
}

export async function createProject(input: Database["public"]["Tables"]["projects"]["Insert"]) {
  if (!input.client_id) throw new Error("Um projeto deve estar vinculado a um cliente.");

  // Bloquear se cliente estiver inativo
  const client = await fetchClient(input.client_id);
  if (client.status === "inactive")
    throw new Error("Não é possível criar projetos para clientes inativos.");

  const { data: u } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("projects")
    .insert({ ...input, owner_id: u.user?.id ?? null })
    .select()
    .single();
  if (error) throw error;

  if (data.briefing?.includes("@")) {
    await handleMentions(data.briefing, {
      title: `Projeto: ${data.name}`,
      link: `/projetos/${data.id}`,
      originType: "projects",
      originId: data.id,
    });
  }

  await logAudit("create", "project", data.id, null, data);
  return data;
}

export async function updateProject(
  id: string,
  patch: Database["public"]["Tables"]["projects"]["Update"],
) {
  const { data, error } = await supabase
    .from("projects")
    .update(patch)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function refreshProjectStats(projectId: string) {
  const { data: jobs, error } = await supabase
    .from("jobs")
    .select("id, done_at, stage_id")
    .eq("project_id", projectId);

  if (error) throw error;

  const { data: stages } = await supabase.from("job_stages").select("id, is_done");
  const doneStageIds = new Set(stages?.filter((s) => s.is_done).map((s) => s.id) || []);

  const total = jobs.length;
  const done = jobs.filter(
    (j) => !!j.done_at || (j.stage_id && doneStageIds.has(j.stage_id)),
  ).length;

  await updateProject(projectId, {
    total_jobs: total,
    completed_jobs: done,
  });
}

export async function deleteProject(id: string) {
  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) throw error;
}

export async function duplicateProject(id: string) {
  const original = await fetchProject(id);
  const { data: u } = await supabase.auth.getUser();
  const {
    id: _omit,
    created_at,
    updated_at,
    ...rest
  } = original as Project & { created_at: string; updated_at: string };
  void _omit;
  void created_at;
  void updated_at;
  const { data, error } = await supabase
    .from("projects")
    .insert({ ...rest, name: `${original.name} (cópia)`, owner_id: u.user?.id ?? null })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function archiveProject(id: string) {
  return updateProject(id, { status: "archived" });
}

export async function fetchProjectStats(projectId: string) {
  const { data: jobs, error } = await supabase
    .from("jobs")
    .select("id, done_at, due_date, stage_id")
    .eq("project_id", projectId);

  if (error) throw error;

  const { data: stages } = await supabase.from("job_stages").select("id, is_done");
  const doneStageIds = new Set(stages?.filter((s) => s.is_done).map((s) => s.id) || []);

  const total = jobs.length;
  const done = jobs.filter(
    (j) => !!j.done_at || (j.stage_id && doneStageIds.has(j.stage_id)),
  ).length;
  const pending = total - done;
  const today = new Date().toISOString().slice(0, 10);
  const overdue = jobs.filter(
    (j) =>
      !j.done_at &&
      !(j.stage_id && doneStageIds.has(j.stage_id)) &&
      j.due_date &&
      j.due_date < today,
  ).length;
  const progress = total === 0 ? 0 : Math.round((done / total) * 100);

  const dmeCount = 0;

  return { total, done, pending, overdue, progress, dmeCount: dmeCount || 0 };
}

// ---------- Jobs ----------
export const JOB_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  not_started: { label: "Nova Demanda", color: "#374151" },
  in_progress: { label: "Em Andamento", color: "#3b82f6" },
  review: { label: "Em Correção", color: "#ffbc45" },
  done: { label: "Concluído", color: "#22c55e" },
  paused: { label: "Aguardando Cliente", color: "#f97316" },
  awaiting_post: { label: "Aguardando postagem", color: "#8b5cf6" },
};

export async function fetchJobHistory(jobId: string) {
  const { data, error } = await supabase
    .from("job_history")
    .select("*")
    .eq("job_id", jobId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function fetchJobAttachments(jobId: string) {
  const { data, error } = await supabase
    .from("job_attachments")
    .select("*")
    .eq("job_id", jobId)
    .order("created_at", { ascending: false });
  if (error) throw error;

  if (!data?.length) return [];

  // Extrair paths e mapear para os objetos originais
  const paths: string[] = [];
  const validAttachments = data.filter((att) => {
    const urlParts = att.file_url.split("/job-attachments/");
    if (urlParts.length < 2) return false;

    const path = urlParts[1];
    if (path.includes("..") || path.startsWith("/")) {
      console.warn("Possível tentativa de path traversal detectada:", path);
      return false;
    }
    paths.push(path);
    return true;
  });

  if (paths.length === 0) return data;

  try {
    // Gerar URLs assinadas em lote (batch)
    const { data: signedUrls, error: signError } = await supabase.storage
      .from("job-attachments")
      .createSignedUrls(paths, 3600);

    if (signError) throw signError;

    // Criar um mapa de path -> signedUrl para remontagem eficiente
    const urlMap = new Map(signedUrls?.map((item) => [item.path, item.signedUrl]) || []);

    return data.map((att) => {
      const urlParts = att.file_url.split("/job-attachments/");
      const path = urlParts[1];
      const signedUrl = urlMap.get(path);

      return {
        ...att,
        file_url: signedUrl || att.file_url,
      };
    });
  } catch (e) {
    console.warn("Erro ao gerar URLs assinadas em lote para anexos", e);
    return data;
  }
}

export async function addJobAttachment(input: {
  job_id: string;
  file_name: string;
  file_url: string;
  file_type?: string;
  file_size?: number;
  category?: string;
}) {
  const { data: u } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("job_attachments")
    .insert({ ...input, user_id: u.user?.id })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function fetchJobStages(): Promise<JobStage[]> {
  const { data, error } = await supabase
    .from("job_stages")
    .select("*")
    .order("order_index", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

type JobEditorialPost = {
  id: string;
  job_id?: string | null;
  title?: string | null;
  description?: string | null;
  cover_url: string | null;
  social_network: string;
  content_type: string;
  created_at?: string;
};

type JobWithEditorialPost = Job & {
  editorial_posts?: JobEditorialPost | null;
};

function normalizeEditorialPost(
  value: JobEditorialPost | JobEditorialPost[] | null | undefined,
): JobEditorialPost | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export function mergeLegacyEditorialPosts(
  jobs: JobWithEditorialPost[],
  posts: JobEditorialPost[],
): JobWithEditorialPost[] {
  const postByJobId = new Map<string, JobEditorialPost>();

  for (const post of posts) {
    if (post.job_id && !postByJobId.has(post.job_id)) {
      postByJobId.set(post.job_id, post);
    }
  }

  return jobs.map((job) => {
    const directPost = normalizeEditorialPost(job.editorial_posts);
    const legacyPost = postByJobId.get(job.id);

    if (directPost || !legacyPost) {
      return directPost && job.editorial_posts !== directPost
        ? { ...job, editorial_posts: directPost }
        : job;
    }

    return { ...job, editorial_posts: legacyPost };
  });
}

export type DashboardJob = Pick<
  Job,
  | "id"
  | "client_id"
  | "status"
  | "due_date"
  | "done_at"
  | "created_at"
  | "custom_fields"
  | "main_responsible_id"
  | "assignee_id"
>;

/** Carrega somente os campos usados pelos gráficos, sem anexos e roteiros. */
export async function fetchDashboardJobs(): Promise<DashboardJob[]> {
  const { data, error } = await supabase
    .from("jobs")
    .select(
      "id, client_id, status, due_date, done_at, created_at, custom_fields, main_responsible_id, assignee_id",
    )
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function fetchJobs(
  filters: { projectId?: string; clientId?: string; serviceId?: string; period?: string } = {},
): Promise<Job[]> {
  let q = supabase
    .from("jobs")
    .select(
      "*, clients(id, name, company, logo_url), projects(id, name), services(id, name), editorial_posts!jobs_editorial_post_id_fkey(id, title, cover_url, social_network, content_type, description), launch_grid_products!jobs_launch_product_id_fkey(id, image_url), job_attachments(id, file_url, file_type), scripts!scripts_job_id_fkey(id, title, platform, content_type, script_scenes(id, reference_image_url, scene_number, visual, speech, production_notes)), job_checklist(content)",
    )
    .order("order_index", { ascending: true })
    .order("created_at", { ascending: false });
  if (filters.projectId) q = q.eq("project_id", filters.projectId);
  if (filters.clientId) q = q.eq("client_id", filters.clientId);
  if (filters.serviceId) q = q.eq("service_id", filters.serviceId);
  if (filters.period && filters.period !== "all") q = q.eq("period", filters.period);
  const { data, error } = await q;
  if (error) throw error;

  const jobs = (data ?? []) as unknown as JobWithEditorialPost[];
  if (jobs.length === 0) return [];

  const { data: legacyPosts, error: legacyPostsError } = await supabase
    .from("editorial_posts")
    .select("id, job_id, title, description, cover_url, social_network, content_type, created_at")
    .in(
      "job_id",
      jobs.map((job) => job.id),
    )
    .order("created_at", { ascending: false });
  if (legacyPostsError) throw legacyPostsError;

  return mergeLegacyEditorialPosts(jobs, (legacyPosts ?? []) as JobEditorialPost[]) as Job[];
}

export async function createJob(
  input: Database["public"]["Tables"]["jobs"]["Insert"] & {
    period?: string | null;
    job_type?: string | null;
  },
) {
  if (!input.due_date) throw new Error("Prazo final é obrigatório");
  if (!input.project_id) throw new Error("Um job deve estar vinculado a um projeto.");
  if (!input.client_id) throw new Error("Um job deve estar vinculado a um cliente.");
  if (!input.strategic_node_id || !input.planning_month) {
    throw new Error("Jobs de cliente precisam estar vinculados a uma ação estratégica e a um mês.");
  }

  const project = await fetchProject(input.project_id);
  if (project.status === "finished")
    throw new Error("Não é possível criar jobs em projetos encerrados.");
  if (project.client_id !== input.client_id) {
    throw new Error("O projeto selecionado precisa pertencer ao mesmo cliente do job.");
  }

  const client = await fetchClient(input.client_id || project.client_id!);
  if (client.status === "inactive")
    throw new Error("Não é possível criar jobs para clientes inativos.");

  // Herança de campos se não fornecidos
  const finalInput = {
    ...input,
    client_id: input.client_id || project.client_id || null,
    project_id: input.project_id || null,
    main_responsible_id: input.main_responsible_id || null,
  };

  // Limpeza de campos UUID vazios para evitar erro de sintaxe
  const cleanInputFinal = Object.entries(finalInput).reduce((acc, [key, value]) => {
    acc[key] = value === "" || value === "null" || value === "undefined" ? null : value;
    return acc;
  }, {} as any);

  const { data: linkedEditorialPost } = cleanInputFinal.editorial_post_id
    ? await supabase
        .from("editorial_posts")
        .select("title, description, social_network, content_type")
        .eq("id", cleanInputFinal.editorial_post_id)
        .maybeSingle()
    : { data: null };
  const metadataFields = { ...(cleanInputFinal.custom_fields ?? {}) };
  if (linkedEditorialPost) {
    if (metadataFields.social_network === "other") delete metadataFields.social_network;
    if (metadataFields.content_format === "other") delete metadataFields.content_format;
  }
  const metadataSource = {
    title: cleanInputFinal.title,
    job_type: cleanInputFinal.job_type,
    custom_fields: metadataFields,
    editorial_posts: linkedEditorialPost,
    description: cleanInputFinal.description,
    checklist: [],
  };
  cleanInputFinal.custom_fields = metadataFields;
  const metadata = getJobContentMetadata(metadataSource);
  const normalizedTitle = normalizeJobTitle(metadataSource);
  cleanInputFinal.custom_fields = mergeJobMetadata(cleanInputFinal.custom_fields, {
    ...metadata,
    titleComplement: getJobTitleComplement(metadataSource),
  });
  cleanInputFinal.title = normalizedTitle;

  // Validação dos vínculos de origem (Serviço, Editorial, Produto de Lançamento ou Demanda Extra / DME)
  const isEditorial = !!cleanInputFinal.editorial_post_id;
  const isLaunchProduct = !!cleanInputFinal.launch_product_id;
  const isDme = !!cleanInputFinal.dme_id;

  // Garantir que campos obrigatórios não são nulos após limpeza
  if (!cleanInputFinal.client_id || !cleanInputFinal.project_id) {
    const missing = [];
    if (!cleanInputFinal.client_id) missing.push("Cliente");
    if (!cleanInputFinal.project_id) missing.push("Projeto");
    throw new Error(`Vínculos obrigatórios ausentes: ${missing.join(", ")}.`);
  }

  // Garantir service_id não-nulo se o banco de dados exigir constraint NOT NULL
  if (!cleanInputFinal.service_id) {
    try {
      // 1. Tentar pegar o primeiro serviço ativo do catálogo
      const { data: activeServices } = await supabase
        .from("services")
        .select("id")
        .eq("is_active", true)
        .order("order_index", { ascending: true })
        .limit(1);

      if (activeServices && activeServices.length > 0) {
        cleanInputFinal.service_id = activeServices[0].id;
      } else {
        // 2. Se não houver ativos, tentar qualquer serviço existente
        const { data: anyServices } = await supabase.from("services").select("id").limit(1);

        if (anyServices && anyServices.length > 0) {
          cleanInputFinal.service_id = anyServices[0].id;
        }
      }
    } catch (svcErr) {
      console.warn("createJob: Erro ao buscar fallback de service_id:", svcErr);
    }
  }

  console.log("createJob: Final payload after cleaning", cleanInputFinal);

  const { data, error } = await supabase.from("jobs").insert(cleanInputFinal).select().single();

  if (error) {
    console.error("createJob: Supabase error", error);
    // Erro de foreign key ou violação de RLS são comuns aqui
    if (error.code === "23503")
      throw new Error("Erro de vínculo: Verifique se o Cliente, Projeto e Serviço existem.");
    if (error.code === "42501") throw new Error("Permissão negada para criar este job.");
    throw error;
  }

  // Criar evento na agenda se houver prazo
  if (data.due_date) {
    const { data: userData } = await supabase.auth.getUser();
    await supabase.from("calendar_events").insert({
      title: `Job: ${data.title}`,
      client_id: data.client_id,
      project_id: data.project_id,
      starts_at: data.due_date,
      kind: "task",
      origin_type: "job",
      origin_id: data.id,
      source: "system",
      created_by: userData.user?.id,
    } as any);
  }

  const { data: userData } = await supabase.auth.getUser();
  if (data.assignee_id && data.assignee_id !== userData.user?.id) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("display_name, full_name")
      .eq("id", userData.user?.id || "")
      .maybeSingle();
    const authorName = profiles?.display_name || profiles?.full_name || "Alguém";

    await notify({
      userId: data.assignee_id,
      title: "Novo Job Atribuído",
      description: `${authorName} designou você como responsável do job ${data.title}`,
      category: "job",
      originType: "jobs",
      originId: data.id,
      link: `/jobs?jobId=${data.id}`,
    });
  }

  // Checklist padrão é inicializado via trigger no banco de dados (tr_initialize_job_checklist)

  await logAudit("create", "job", data.id, null, data);
  await refreshProjectStats(data.project_id);
  return data;
}

// Bi-directional sync helpers between Kanban stage_id and job status field.
function stageToStatus(
  stage: { name?: string | null; is_done?: boolean | null } | undefined | null,
): string | null {
  if (!stage) return null;
  if (stage.is_done) return "done";
  const n = (stage.name || "").toLowerCase();
  if (n.includes("correç") || n.includes("revis")) return "review";
  if (n.includes("postagem")) return "awaiting_post";
  if (n.includes("aguardando")) return "paused";
  if (n.includes("andamento")) return "in_progress";
  if (n.includes("nova") || n.includes("demanda")) return "not_started";
  return null;
}
function statusToStageId(
  status: string,
  stages: Array<{
    id: string;
    name: string | null;
    is_done: boolean | null;
    order_index: number | null;
  }>,
): string | null {
  if (!stages?.length) return null;
  const find = (pred: (s: (typeof stages)[number]) => boolean) => stages.find(pred)?.id ?? null;
  switch (status) {
    case "done":
      return find((s) => !!s.is_done);
    case "review":
      return find(
        (s) =>
          (s.name || "").toLowerCase().includes("correç") ||
          (s.name || "").toLowerCase().includes("revis"),
      );
    case "paused":
      return find((s) => {
        const name = (s.name || "").toLowerCase();
        return name.includes("aguardando") && !name.includes("postagem");
      });
    case "awaiting_post":
      return find((s) => (s.name || "").toLowerCase().includes("postagem"));
    case "in_progress":
      return find((s) => (s.name || "").toLowerCase().includes("andamento"));
    case "not_started": {
      const sorted = [...stages]
        .filter((s) => !s.is_done)
        .sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));
      return sorted[0]?.id ?? null;
    }
    default:
      return null;
  }
}

export async function updateJob(id: string, patch: Database["public"]["Tables"]["jobs"]["Update"]) {
  if (patch.due_date === null) throw new Error("Prazo final é obrigatório");

  // Checklist validation on completion
  if (patch.status === "done" || patch.done_at) {
    const checklist = await fetchChecklist(id);
    const pending = checklist.filter((it) => !it.done);
    if (pending.length > 0) {
      throw new Error(`Existem ${pending.length} tarefas pendentes no checklist.`);
    }
  }

  const { data: originalJob } = await supabase
    .from("jobs")
    .select("status, assignee_id, title, team_involved")
    .eq("id", id)
    .single();

  const contentWasChanged =
    patch.description !== undefined ||
    patch.title !== undefined ||
    patch.custom_fields !== undefined ||
    patch.job_type !== undefined;

  if (contentWasChanged) {
    const { data: metadataJob, error: metadataJobError } = await supabase
      .from("jobs")
      .select(
        "title, description, job_type, custom_fields, editorial_post_id, editorial_posts!jobs_editorial_post_id_fkey(id, title, description, social_network, content_type), scripts!scripts_job_id_fkey(id, title, platform, content_type, script_scenes(visual, speech, production_notes)), job_checklist(content)",
      )
      .eq("id", id)
      .single();
    if (metadataJobError) throw metadataJobError;

    const { data: legacyPost, error: legacyPostError } = await supabase
      .from("editorial_posts")
      .select("id, job_id, title, description, social_network, content_type")
      .eq("job_id", id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (legacyPostError) throw legacyPostError;

    const metadataFields = {
      ...(metadataJob.custom_fields && typeof metadataJob.custom_fields === "object"
        ? (metadataJob.custom_fields as Record<string, unknown>)
        : {}),
      ...(patch.custom_fields && typeof patch.custom_fields === "object"
        ? (patch.custom_fields as Record<string, unknown>)
        : {}),
    };
    if (patch.title !== undefined) delete metadataFields.title_complement;

    const metadataSource = {
      title: patch.title ?? metadataJob.title,
      description: patch.description ?? metadataJob.description,
      job_type: patch.job_type ?? metadataJob.job_type,
      custom_fields: metadataFields,
      editorial_posts: metadataJob.editorial_posts ?? legacyPost,
      scripts: metadataJob.scripts,
      checklist: metadataJob.job_checklist,
    };
    const metadata = getJobContentMetadata(metadataSource);
    const normalizedTitle = normalizeJobTitle(metadataSource);

    (patch as Database["public"]["Tables"]["jobs"]["Update"]).custom_fields = mergeJobMetadata(
      metadataFields,
      {
        ...metadata,
        titleComplement: getJobTitleComplement(metadataSource),
      },
    ) as Database["public"]["Tables"]["jobs"]["Update"]["custom_fields"];
    patch.title = normalizedTitle;
  }

  // Bi-directional sync: if caller updated stage_id but not status (or vice-versa), fill the counterpart.
  if (patch.stage_id && patch.status === undefined) {
    const { data: stage } = await supabase
      .from("job_stages")
      .select("name, is_done")
      .eq("id", patch.stage_id)
      .maybeSingle();
    const mapped = stageToStatus(stage);
    if (mapped) (patch as any).status = mapped;
    if (stage?.is_done && patch.done_at === undefined)
      (patch as any).done_at = new Date().toISOString();
    if (stage && !stage.is_done && patch.done_at === undefined) (patch as any).done_at = null;
  } else if (patch.status && patch.stage_id === undefined) {
    const { data: stages } = await supabase
      .from("job_stages")
      .select("id, name, is_done, order_index");
    const mappedId = statusToStageId(patch.status as string, stages ?? []);
    if (mappedId) (patch as any).stage_id = mappedId;
  }

  const { data, error } = await supabase.from("jobs").update(patch).eq("id", id).select().single();
  if (error) throw error;

  // Sync stage_id -> launch_grid_products.status_id (when job came from a grid product)
  if (patch.stage_id !== undefined && (data as any)?.launch_product_id) {
    await supabase
      .from("launch_grid_products")
      .update({ status_id: (patch as any).stage_id })
      .eq("id", (data as any).launch_product_id);
  }

  const { data: userData } = await supabase.auth.getUser();
  const currentUserId = userData.user?.id;

  const { data: profiles } = await supabase
    .from("profiles")
    .select("display_name, full_name")
    .eq("id", currentUserId || "")
    .maybeSingle();
  const authorName = profiles?.display_name || profiles?.full_name || "Alguém";

  // Notificação de atribuição
  if (
    patch.assignee_id &&
    patch.assignee_id !== originalJob?.assignee_id &&
    patch.assignee_id !== currentUserId
  ) {
    await notify({
      userId: patch.assignee_id,
      title: "Novo Job Atribuído",
      description: `${authorName} designou você como responsável do job ${data.title}`,
      category: "job",
      originType: "jobs",
      originId: data.id,
      link: `/jobs?jobId=${data.id}`,
    });
  }

  // Notificação de mudança de status para a equipe
  if (patch.status && originalJob && patch.status !== originalJob.status) {
    const teamInvolved = (originalJob as any).team_involved || [];
    const statusLabel =
      JOB_STATUS_LABELS[patch.status as keyof typeof JOB_STATUS_LABELS]?.label || patch.status;

    for (const member of teamInvolved) {
      // team_involved can be an array of objects {"user_id": "...", "role": "..."} or just strings
      const userId = typeof member === "string" ? member : member?.user_id;

      if (!userId || userId === currentUserId) continue;
      await notify({
        userId: userId,
        title: `Status alterado: ${data.title}`,
        description: `O job ${data.title} foi atualizado para ${statusLabel}`,
        category: "job",
        originType: "jobs",
        originId: data.id,
        link: `/jobs?jobId=${data.id}`,
      });
    }
  }

  await logAudit("update", "job", id, null, patch);
  await refreshProjectStats(data.project_id);
  return data;
}

export async function deleteJob(id: string) {
  const { data: job } = await supabase.from("jobs").select("project_id").eq("id", id).maybeSingle();

  // 1. Desvincular posts editoriais associados a este job para não violar Foreign Keys
  await supabase
    .from("editorial_posts")
    .update({ job_id: null } as any)
    .eq("job_id", id);

  // 2. Limpar registros dependentes filhos antes de excluir o job
  await Promise.allSettled([
    supabase.from("job_approval_logs").delete().eq("job_id", id),
    supabase.from("job_attachments").delete().eq("job_id", id),
    supabase.from("job_checklist").delete().eq("job_id", id),
    supabase.from("job_comments").delete().eq("job_id", id),
    supabase.from("job_history").delete().eq("job_id", id),
  ]);

  // 3. Excluir o Job
  const { error } = await supabase.from("jobs").delete().eq("id", id);
  if (error) throw error;

  if (job?.project_id) {
    await refreshProjectStats(job.project_id);
  }
}

export async function moveJob(
  id: string,
  stageId: string,
  extras: { done_at?: string | null } = {},
) {
  return updateJob(id, { stage_id: stageId, ...extras });
}

export async function migrateJob(
  id: string,
  destination: { project_id: string | null; planning_month: string | null },
) {
  if (!destination.project_id) throw new Error("Selecione uma campanha de destino.");
  if (!destination.planning_month) throw new Error("Selecione o mês de destino.");

  const { data, error } = await supabase
    .from("jobs")
    .update({
      project_id: destination.project_id,
      planning_month: destination.planning_month,
      period: destination.planning_month,
    })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;

  await logAudit("migrate", "job", id, null, {
    project_id: destination.project_id,
    planning_month: destination.planning_month,
  });
  await refreshProjectStats(destination.project_id);
  return data;
}

export async function duplicateJob(id: string) {
  // 1. Fetch original job
  const { data: original, error: fetchErr } = await supabase
    .from("jobs")
    .select("*")
    .eq("id", id)
    .single();

  if (fetchErr) throw fetchErr;

  // 2. Prepare new job data (exclude internal fields)
  const { id: _oldId, created_at, updated_at, done_at, ...jobData } = original;
  void _oldId;
  void created_at;
  void updated_at;
  void done_at;

  const { data: newJob, error: insertErr } = await supabase
    .from("jobs")
    .insert({
      ...jobData,
      title: `${original.title} (cópia)`,
      status: "not_started", // Reset status for the copy
    })
    .select()
    .single();

  if (insertErr) throw insertErr;

  // 3. Duplicate Checklist Items
  const checklist = await fetchChecklist(id);
  if (checklist.length > 0) {
    const newItems = checklist.map((item) => {
      const { id: _i, created_at: _c, job_id: _j, ...rest } = item as any;
      return { ...rest, job_id: newJob.id };
    });
    await supabase.from("job_checklist").insert(newItems);
  }

  if (newJob && newJob.project_id) {
    await refreshProjectStats(newJob.project_id);
  }

  return newJob;
}

export async function deleteJobStage(id: string) {
  // Check if stage has jobs
  const { count } = await supabase
    .from("jobs")
    .select("id", { count: "exact", head: true })
    .eq("stage_id", id);
  if (count && count > 0) {
    throw new Error(
      `Não é possível excluir uma coluna que contém ${count} jobs. Mova os jobs para outra coluna primeiro.`,
    );
  }
  const { error } = await supabase.from("job_stages").delete().eq("id", id);
  if (error) throw error;
}

export async function fetchChecklist(jobId: string): Promise<JobChecklist[]> {
  const { data, error } = await supabase
    .from("job_checklist")
    .select("*")
    .eq("job_id", jobId)
    .order("order_index", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function addChecklistItem(jobId: string, content: string) {
  // Calcula o próximo order_index para manter a ordem de inserção (novos no final).
  const { data: last } = await supabase
    .from("job_checklist")
    .select("order_index")
    .eq("job_id", jobId)
    .order("order_index", { ascending: false })
    .limit(1)
    .maybeSingle();
  const nextOrder = ((last?.order_index ?? 0) as number) + 1;

  const { data, error } = await supabase
    .from("job_checklist")
    .insert({ job_id: jobId, content, order_index: nextOrder })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function toggleChecklistItem(id: string, done: boolean) {
  // Buscar o item antes pra saber se virou done agora (e seu job/order_index).
  const { data: before } = await supabase
    .from("job_checklist")
    .select("job_id, done, order_index, content, responsible_id")
    .eq("id", id)
    .maybeSingle();

  const { error: updateError } = await supabase.from("job_checklist").update({ done }).eq("id", id);

  if (updateError) {
    console.error("ERRO COMPLETO DO SUPABASE AO ATUALIZAR CHECKLIST:", updateError);
    throw updateError;
  }

  const jobId = before?.job_id;
  if (jobId) {
    // Recalcular porcentagem de progresso da tarefa
    const { data: items } = await supabase.from("job_checklist").select("done").eq("job_id", jobId);

    if (items) {
      const totalCount = items.length;
      const completedCount = items.filter((it) => it.done).length;
      const progressPercentage =
        totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

      await supabase
        .from("jobs")
        .update({
          completed_steps: completedCount,
          total_steps: totalCount,
          progress_percentage: progressPercentage,
        } as any)
        .eq("id", jobId);
    }

    // Próximo da fila de execução do checklist: quando este item acabou de ser
    // marcado como feito, avisa o responsável do próximo item pendente por popup.
    const becameDone = done === true && before?.done !== true;
    if (becameDone) {
      const { data: nextItems } = await supabase
        .from("job_checklist")
        .select("id, content, responsible_id, order_index")
        .eq("job_id", jobId)
        .eq("done", false)
        .neq("id", id)
        .order("order_index", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: true })
        .limit(1);

      const next = nextItems?.[0];
      if (next && next.responsible_id) {
        const { data: userData } = await supabase.auth.getUser();
        const currentUserId = userData.user?.id;

        if (next.responsible_id !== currentUserId) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("display_name, full_name")
            .eq("id", currentUserId || "")
            .maybeSingle();
          const authorName = profile?.display_name || profile?.full_name || "Alguém";

          const { data: job } = await supabase
            .from("jobs")
            .select("title")
            .eq("id", jobId)
            .maybeSingle();

          await notify({
            userId: next.responsible_id,
            title: `Sua vez: ${next.content}`,
            description: `${authorName} concluiu "${before?.content ?? "a etapa anterior"}"${job?.title ? ` no job ${job.title}` : ""}. Agora é com você.`,
            category: "assignment",
            originType: "jobs",
            originId: jobId,
            link: `/jobs?jobId=${jobId}`,
          });
        }
      }
    }
  }
}

export async function updateChecklistItem(id: string, patch: Partial<JobChecklist>) {
  const { data, error } = await supabase
    .from("job_checklist")
    .update(patch)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteChecklistItem(id: string) {
  const { error } = await supabase.from("job_checklist").delete().eq("id", id);
  if (error) throw error;
}

export async function reorderChecklist(items: { id: string; order_index: number }[]) {
  // Atualiza order_index de cada item para refletir a nova ordem manual.
  await Promise.all(
    items.map((it) =>
      supabase.from("job_checklist").update({ order_index: it.order_index }).eq("id", it.id),
    ),
  );
}

export function priorityColor(p: string) {
  switch (p) {
    case "high":
    case "urgent":
      return "#ef4444"; // Vermelho
    case "low":
      return "#22c55e"; // Verde
    default:
      return "#3b82f6"; // Azul (Normal)
  }
}

export function priorityLabel(p: string) {
  return { urgent: "Urgente", high: "Alta", normal: "Normal", low: "Baixa" }[p] ?? p;
}

// ---------- Extra Demands (DME) ----------
export async function fetchExtraDemands(
  filters: { clientId?: string; contractId?: string; status?: string } = {},
) {
  let q = supabase
    .from("extra_demands")
    .select(
      "*, clients(id, name, company, financial_collection_status), contracts!extra_demands_contract_id_fkey(id, title), responsible:profiles!extra_demands_responsible_profile_fkey(id, display_name, full_name)",
    )
    .order("created_at", { ascending: false });
  if (filters.clientId) q = q.eq("client_id", filters.clientId);
  if (filters.contractId) q = q.eq("contract_id", filters.contractId);
  if (filters.status === "active") {
    q = q.not("status", "in", "(completed,rejected,cancelled)");
  } else if (filters.status && filters.status !== "all") {
    q = q.eq("status", filters.status);
  }
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export async function createExtraDemand(
  input: Database["public"]["Tables"]["extra_demands"]["Insert"],
) {
  if (!input.client_id) throw new Error("Uma DME deve estar vinculada a um cliente.");
  const client = await fetchClient(input.client_id);
  if (client.status === "inactive")
    throw new Error("Não é possível criar DMEs para clientes inativos.");
  if (!input.value || Number(input.value) <= 0) {
    throw new Error("Toda DME precisa ter um valor.");
  }
  if (!input.due_date) {
    throw new Error("Informe a data de vencimento da cobrança.");
  }

  const { data: u } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("extra_demands")
    .insert({ ...input, is_billable: true, owner_id: u.user?.id ?? null })
    .select()
    .single();
  if (error) throw error;
  await logAudit("create", "dme", data.id, null, data);
  return data;
}

export async function createExtraDemandsBatch(
  items: Database["public"]["Tables"]["extra_demands"]["Insert"][],
) {
  const results: any[] = [];
  for (const it of items) results.push(await createExtraDemand(it));
  return results;
}

export async function updateExtraDemand(
  id: string,
  patch: Database["public"]["Tables"]["extra_demands"]["Update"],
) {
  const { data, error } = await supabase
    .from("extra_demands")
    .update(patch)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export type DmeEditPatch = {
  title?: string;
  description?: string | null;
  client_id?: string;
  contract_id?: string | null;
  responsible_id?: string | null;
  value?: number;
  due_date?: string | null;
  deadline_days?: number | null;
};

/**
 * Edita uma DME (inclusive já aprovada) preservando status, ID e histórico de
 * aprovação, e mantendo o lançamento financeiro VINCULADO sincronizado.
 *
 * Regras:
 * - Nunca cria nova DME nem novo lançamento financeiro.
 * - O vínculo com o financeiro é sempre por ID (`transaction_id` /
 *   `consolidated_transaction_id`), nunca por valor/nome/cliente/data.
 * - Financeiro pago: bloqueia alteração de valor/vencimento.
 * - Status do financeiro, `nf_status` e `boleto_internal_status` nunca são
 *   alterados automaticamente.
 */
export async function updateExtraDemandWithFinance(id: string, patch: DmeEditPatch) {
  // 1. Estado atual da DME
  const { data: current, error: curErr } = await supabase
    .from("extra_demands")
    .select(
      "id, title, description, value, due_date, status, transaction_id, consolidated_transaction_id, number_display",
    )
    .eq("id", id)
    .single();
  if (curErr) throw curErr;
  const dme = current as any;

  const nextValue = patch.value !== undefined ? Number(patch.value) : Number(dme.value);
  const nextDueDate = patch.due_date !== undefined ? patch.due_date : dme.due_date;
  const valueChanged = Number(dme.value) !== nextValue;
  const dueDateChanged = (dme.due_date ?? null) !== (nextDueDate ?? null);

  if (!nextValue || nextValue <= 0)
    throw new Error("Toda DME precisa ter um valor maior que zero.");
  if (!nextDueDate) throw new Error("Informe a data de vencimento da cobrança.");

  // 2. Localizar o lançamento financeiro REALMENTE vinculado (por ID)
  const linkedTxId: string | null = dme.consolidated_transaction_id || dme.transaction_id || null;
  let linkedTx: any = null;
  if (linkedTxId) {
    const { data: tx } = await supabase
      .from("transactions")
      .select("id, amount, valor_previsto, due_date, status, description")
      .eq("id", linkedTxId)
      .maybeSingle();
    linkedTx = tx ?? null;
  }
  if (!linkedTx && dme.status === "approved") {
    // Fallback pelo vínculo estrutural (FK extra_demand_id) — ainda é vínculo por ID.
    const { data: tx } = await supabase
      .from("transactions")
      .select("id, amount, valor_previsto, due_date, status, description")
      .eq("extra_demand_id", id)
      .neq("status", "cancelled")
      .maybeSingle();
    linkedTx = tx ?? null;
  }

  const isConsolidated =
    !!dme.consolidated_transaction_id && linkedTx?.id === dme.consolidated_transaction_id;

  // 3. Proteção: financeiro já pago
  if (linkedTx && linkedTx.status === "paid" && (valueChanged || dueDateChanged)) {
    throw new Error(
      "Esta demanda possui um lançamento financeiro já pago. Não é possível alterar o valor automaticamente.",
    );
  }

  // 4. Atualizar a DME (status e histórico de aprovação são preservados —
  //    nenhum campo de status/approved_at é enviado).
  const dmePatch: Database["public"]["Tables"]["extra_demands"]["Update"] & Record<string, any> =
    {};
  if (patch.title !== undefined) dmePatch.title = patch.title.trim();
  if (patch.description !== undefined) dmePatch.description = patch.description?.trim() || null;
  if (patch.client_id !== undefined) dmePatch.client_id = patch.client_id;
  if (patch.contract_id !== undefined) dmePatch.contract_id = patch.contract_id || null;
  if (patch.responsible_id !== undefined) dmePatch.responsible_id = patch.responsible_id || null;
  if (patch.deadline_days !== undefined) dmePatch.deadline_days = patch.deadline_days ?? null;
  if (valueChanged) dmePatch.value = nextValue;
  if (dueDateChanged) dmePatch.due_date = nextDueDate;

  const { data: updated, error: updErr } = await supabase
    .from("extra_demands")
    .update(dmePatch as any)
    .eq("id", id)
    .select()
    .single();
  if (updErr) throw updErr;

  // 5. Sincronizar o lançamento EXISTENTE (nunca criar outro)
  let financeSynced = false;
  let financeWarning: string | null = null;

  const titleChanged = patch.title !== undefined && patch.title.trim() !== dme.title;
  if (
    linkedTx &&
    linkedTx.status !== "paid" &&
    linkedTx.status !== "cancelled" &&
    (valueChanged || dueDateChanged || titleChanged)
  ) {
    const txPatch: Database["public"]["Tables"]["transactions"]["Update"] & Record<string, any> =
      {};

    if (dueDateChanged && !isConsolidated) txPatch.due_date = nextDueDate;

    if (valueChanged) {
      if (isConsolidated) {
        // Recalcula o total do lançamento consolidado a partir das DMEs vinculadas.
        const { data: siblings } = await supabase
          .from("extra_demands")
          .select("value")
          .eq("consolidated_transaction_id", linkedTx.id);
        const newAmount = (siblings ?? []).reduce(
          (acc: number, s: any) => acc + Number(s.value || 0),
          0,
        );
        txPatch.amount = newAmount;
        txPatch.valor_previsto = newAmount;
      } else {
        txPatch.amount = nextValue;
        txPatch.valor_previsto = nextValue;
      }
    }

    // Descrição só é sincronizada quando o lançamento é exclusivo da DME e a
    // relação de descrição já existe hoje (número + título).
    if (!isConsolidated && patch.title !== undefined && dme.number_display) {
      const legacy = `${dme.number_display} - ${dme.title}`;
      if ((linkedTx.description || "") === legacy) {
        txPatch.description = `${dme.number_display} - ${dmePatch.title ?? dme.title}`;
      }
    }

    if (Object.keys(txPatch).length > 0) {
      const { error: txErr } = await supabase
        .from("transactions")
        .update(txPatch as any)
        .eq("id", linkedTx.id);
      if (txErr) {
        // Reverte a DME para preservar a consistência DME ↔ financeiro.
        await supabase
          .from("extra_demands")
          .update({ value: dme.value, due_date: dme.due_date })
          .eq("id", id);
        throw new Error(
          "Falha ao atualizar o lançamento financeiro vinculado. A alteração de valor/vencimento foi revertida para manter a consistência.",
        );
      }
      financeSynced = true;
      if (isConsolidated) {
        financeWarning =
          "Esta DME faz parte de uma cobrança consolidada: o total foi recalculado, mas revise Nota Fiscal e Boleto do lançamento.";
      }
    }
  } else if (!linkedTx && (valueChanged || dueDateChanged) && dme.status === "approved") {
    financeWarning = "Nenhum lançamento financeiro vinculado foi encontrado para esta DME.";
  }

  await logAudit(
    "update",
    "dme",
    id,
    {
      value: dme.value,
      due_date: dme.due_date,
      title: dme.title,
      description: dme.description,
    },
    {
      ...dmePatch,
      finance_transaction_id: linkedTx?.id ?? null,
      finance_synced: financeSynced,
    },
  );

  return { dme: updated, financeSynced, financeWarning, financePaid: linkedTx?.status === "paid" };
}

export async function deleteExtraDemand(id: string) {
  const { error } = await supabase.from("extra_demands").delete().eq("id", id);
  if (error) throw error;
}

export async function approveExtraDemand(id: string) {
  return updateExtraDemand(id, { status: "approved" });
}

export async function rejectExtraDemand(id: string, reason?: string) {
  return updateExtraDemand(id, { status: "rejected", rejection_reason: reason ?? null });
}

export function getDmePublicUrl(token: string) {
  return `${window.location.origin}/dme/${token}`;
}

async function logAudit(
  action: string,
  entity_type: string,
  entity_id: string,
  old_data: any,
  new_data: any,
) {
  try {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;

    await supabase.from("audit_logs").insert({
      user_id: u.user.id,
      action,
      entity_type,
      entity_id,
      old_data,
      new_data,
    });
  } catch (e) {
    console.error("Audit log failed", e);
  }
}
