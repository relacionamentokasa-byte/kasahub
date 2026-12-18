import { supabase } from "@/integrations/supabase/client";

export type StrategicNodeType =
  | "objective"
  | "evidence"
  | "idea"
  | "hypothesis"
  | "direction"
  | "action"
  | "result";

export type StrategicNodeStatus = "draft" | "active" | "planned" | "done" | "archived";

export interface StrategicPlan {
  id: string;
  client_id: string;
  title: string;
  cycle_start: string | null;
  cycle_end: string | null;
  main_goal: string;
  status: string;
  owner_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface StrategicNode {
  id: string;
  plan_id: string;
  type: StrategicNodeType;
  title: string;
  description: string | null;
  color: string | null;
  position_x: number;
  position_y: number;
  sort_order: number;
  status: StrategicNodeStatus;
  linked_project_id: string | null;
  linked_job_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface StrategicEdge {
  id: string;
  plan_id: string;
  source_node_id: string;
  target_node_id: string;
  relation: string;
  label: string | null;
  created_at: string;
}

export interface StrategicActionCalendar {
  id: string;
  strategic_node_id: string;
  name: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface StrategicActionJob {
  id: string;
  strategic_node_id: string;
  planning_month: string;
  calendar_id: string | null;
  job_id: string | null;
  project_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface StrategicMapData {
  plan: StrategicPlan | null;
  nodes: StrategicNode[];
  edges: StrategicEdge[];
  calendars: StrategicActionCalendar[];
  actionJobs: StrategicActionJob[];
}

export const strategicMapQueryKey = (clientId: string) => ["strategic-map", clientId] as const;

export const planningMonthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;

export function getPlanningRange(metadata: Record<string, unknown> | null | undefined) {
  const legacy = typeof metadata?.planning_month === "string" && planningMonthPattern.test(metadata.planning_month)
    ? metadata.planning_month
    : null;
  const start = typeof metadata?.planning_start === "string" && planningMonthPattern.test(metadata.planning_start)
    ? metadata.planning_start
    : legacy;
  const end = typeof metadata?.planning_end === "string" && planningMonthPattern.test(metadata.planning_end)
    ? metadata.planning_end
    : legacy;

  if (!start || !end || start > end) return null;
  return { start, end };
}

export function planningMonthsInRange(metadata: Record<string, unknown> | null | undefined) {
  const range = getPlanningRange(metadata);
  if (!range) return [];

  const months: string[] = [];
  let cursor = range.start;
  while (cursor <= range.end) {
    months.push(cursor);
    const [year, month] = cursor.split("-").map(Number);
    const next = new Date(year, month, 1);
    cursor = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`;
  }
  return months;
}

export function strategicActionJobsForMonth(
  node: Pick<StrategicNode, "id" | "type" | "linked_job_id" | "metadata">,
  planningMonth: string,
  actionJobs: StrategicActionJob[],
) {
  if (node.type !== "action") return [];

  const monthlyJobs = actionJobs.filter(
    (item) => item.strategic_node_id === node.id && item.planning_month === planningMonth,
  );
  if (monthlyJobs.length > 0) return monthlyJobs;

  const hasAnyExecution = actionJobs.some((item) => item.strategic_node_id === node.id);
  const range = getPlanningRange(node.metadata);
  return !hasAnyExecution && node.linked_job_id && range?.start === planningMonth
    ? [{
        id: `legacy-${node.id}-${planningMonth}`,
        strategic_node_id: node.id,
        planning_month: planningMonth,
        calendar_id: null,
        job_id: node.linked_job_id,
        project_id: null,
        created_at: "",
        updated_at: "",
      }]
    : [];
}

export function strategicActionJobForMonth(
  node: Pick<StrategicNode, "id" | "type" | "linked_job_id" | "metadata">,
  planningMonth: string,
  actionJobs: StrategicActionJob[],
) {
  return strategicActionJobsForMonth(node, planningMonth, actionJobs)[0] ?? null;
}

function assertPlanningMonth(planningMonth: string) {
  if (!planningMonthPattern.test(planningMonth)) {
    throw new Error("O mês da execução precisa estar no formato AAAA-MM.");
  }
}

const db = supabase as any;

function strategicSchemaError(error: { code?: string; message?: string }) {
  if (error.code === "23505" && error.message?.includes("strategic_action_jobs_project_unique_idx")) {
    return new Error(
      "Esta campanha já está vinculada a outra ação ou mês. Escolha uma campanha diferente.",
    );
  }

  if (error.code === "23505" && error.message?.includes("strategic_action_calendars_node_name_idx")) {
    return new Error("Já existe um calendário com esse nome nesta ação.");
  }

  return new Error(
    error.code === "42P01" ||
    error.code === "PGRST202" ||
    error.code === "PGRST205"
      ? "O banco ainda não recebeu a estrutura do Mapa Estratégico. Publique as migrations 20261117210000_create_client_strategic_map.sql, 20261121120000_create_strategic_action_jobs.sql, 20261123130000_add_project_to_strategic_action_jobs.sql e 20261126150000_harden_strategic_monthly_campaigns.sql e 20261208140000_add_strategic_calendars.sql no Supabase/Lovable."
      : error.message ?? "Não foi possível acessar o Mapa Estratégico.",
  );
}

/** Read-only: opening the workspace must never create a plan implicitly. */
export async function fetchStrategicMap(clientId: string): Promise<StrategicMapData> {
  const { data: plan, error: planError } = await db
    .from("strategic_plans")
    .select("*")
    .eq("client_id", clientId)
    .eq("status", "active")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (planError) throw strategicSchemaError(planError);
  if (!plan) return { plan: null, nodes: [], edges: [], calendars: [], actionJobs: [] };

  const { data: nodes, error: nodesError } = await db
    .from("strategic_nodes")
    .select("*")
    .eq("plan_id", plan.id)
    .order("sort_order", { ascending: true });
  if (nodesError) throw nodesError;

  const actionNodeIds = (nodes ?? [])
    .filter((node: { type: string }) => node.type === "action")
    .map((node: { id: string }) => node.id);
  const [
    { data: edges, error: edgesError },
    { data: calendars, error: calendarsError },
    { data: actionJobs, error: actionJobsError },
  ] = await Promise.all([
    db.from("strategic_edges").select("*").eq("plan_id", plan.id),
    actionNodeIds.length
      ? db.from("strategic_action_calendars").select("*").in("strategic_node_id", actionNodeIds).order("sort_order", { ascending: true })
      : Promise.resolve({ data: [], error: null }),
    actionNodeIds.length
      ? db.from("strategic_action_jobs").select("*").in("strategic_node_id", actionNodeIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (edgesError) throw edgesError;
  if (calendarsError && calendarsError.code !== "42P01" && calendarsError.code !== "PGRST205") {
    throw calendarsError;
  }
  if (actionJobsError && actionJobsError.code !== "42P01" && actionJobsError.code !== "PGRST205") {
    throw actionJobsError;
  }

  return {
    plan: plan as StrategicPlan,
    nodes: (nodes ?? []) as StrategicNode[],
    edges: (edges ?? []) as StrategicEdge[],
    calendars: (calendars ?? []) as StrategicActionCalendar[],
    actionJobs: (actionJobs ?? []) as StrategicActionJob[],
  };
}

export async function createStrategicPlan(input: Pick<StrategicPlan, "client_id"> & Partial<Pick<StrategicPlan, "title" | "main_goal" | "cycle_start" | "cycle_end">>) {
  const { data, error } = await db
    .from("strategic_plans")
    .insert({
      client_id: input.client_id,
      title: input.title ?? "Plano estratégico",
      main_goal: input.main_goal ?? "",
      cycle_start: input.cycle_start ?? null,
      cycle_end: input.cycle_end ?? null,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as StrategicPlan;
}

export async function updateStrategicPlan(id: string, patch: Partial<Pick<StrategicPlan, "title" | "main_goal" | "cycle_start" | "cycle_end">>) {
  const { data, error } = await db.from("strategic_plans").update(patch).eq("id", id).select("*").single();
  if (error) throw error;
  return data as StrategicPlan;
}

export async function createStrategicNode(input: {
  plan_id: string;
  type: StrategicNodeType;
  title: string;
  description?: string | null;
  color?: string | null;
  position_x?: number;
  position_y?: number;
  sort_order?: number;
  status?: StrategicNodeStatus;
  metadata?: Record<string, unknown>;
}) {
  const { data, error } = await db.from("strategic_nodes").insert(input).select("*").single();
  if (error) throw error;
  return data as StrategicNode;
}

export async function updateStrategicNode(id: string, patch: Partial<StrategicNode>) {
  const allowed = {
    type: patch.type,
    title: patch.title,
    description: patch.description,
    color: patch.color,
    position_x: patch.position_x,
    position_y: patch.position_y,
    sort_order: patch.sort_order,
    status: patch.status,
    linked_project_id: patch.linked_project_id,
    linked_job_id: patch.linked_job_id,
    metadata: patch.metadata,
  };
  const cleanPatch = Object.fromEntries(Object.entries(allowed).filter(([, value]) => value !== undefined));
  const { data, error } = await db.from("strategic_nodes").update(cleanPatch).eq("id", id).select("*").single();
  if (error) throw error;
  return data as StrategicNode;
}

export async function deleteStrategicNode(id: string) {
  const { count, error } = await db
    .from("strategic_nodes")
    .delete({ count: "exact" })
    .eq("id", id);

  if (error) throw error;
  if (count !== 1) throw new Error("O elemento não foi removido. Verifique suas permissões no mapa estratégico.");
}

export async function createStrategicEdge(input: Omit<StrategicEdge, "id" | "created_at">) {
  const { data, error } = await db.from("strategic_edges").insert(input).select("*").single();
  if (error) throw error;
  return data as StrategicEdge;
}

export async function deleteStrategicEdge(id: string) {
  const { error } = await db.from("strategic_edges").delete().eq("id", id);
  if (error) throw error;
}

export async function createStrategicActionCalendar(input: {
  strategic_node_id: string;
  name: string;
  sort_order?: number;
}) {
  const name = input.name.trim();
  if (!name) throw new Error("Informe um nome para o calendário.");

  const { data, error } = await db
    .from("strategic_action_calendars")
    .insert({
      strategic_node_id: input.strategic_node_id,
      name,
      sort_order: input.sort_order ?? 0,
    })
    .select("*")
    .single();
  if (error) throw strategicSchemaError(error);
  return data as StrategicActionCalendar;
}

export async function upsertStrategicActionJob(input: {
  strategic_node_id: string;
  planning_month: string;
  calendar_id: string;
  job_id?: string | null;
  project_id?: string | null;
}) {
  assertPlanningMonth(input.planning_month);

  const { data: existing, error: existingError } = await db
    .from("strategic_action_jobs")
    .select("*")
    .eq("calendar_id", input.calendar_id)
    .eq("planning_month", input.planning_month)
    .maybeSingle();
  if (existingError) throw strategicSchemaError(existingError);

  if (input.project_id) {
    const { data: projectLinks, error: projectLinksError } = await db
      .from("strategic_action_jobs")
      .select("strategic_node_id, planning_month")
      .eq("project_id", input.project_id);
    if (projectLinksError) throw strategicSchemaError(projectLinksError);

    const conflictingLink = (projectLinks ?? []).find(
      (link: { strategic_node_id: string; planning_month: string }) =>
        link.strategic_node_id !== input.strategic_node_id ||
        link.planning_month !== input.planning_month,
    );
    if (conflictingLink) {
      throw new Error(
        "Esta campanha já está vinculada a outra ação ou mês. Escolha uma campanha diferente.",
      );
    }
  }

  const payload: Record<string, unknown> = {
    strategic_node_id: input.strategic_node_id,
    planning_month: input.planning_month,
    calendar_id: input.calendar_id,
  };
  if (input.job_id !== undefined || existing) {
    payload.job_id = input.job_id !== undefined ? input.job_id : existing.job_id;
  }
  if (input.project_id !== undefined || existing) {
    payload.project_id = input.project_id !== undefined ? input.project_id : existing.project_id;
  }

  const query = existing
    ? db.from("strategic_action_jobs").update(payload).eq("id", existing.id)
    : db.from("strategic_action_jobs").insert(payload);
  const { data, error } = await query.select("*").single();

  if (error) throw strategicSchemaError(error);
  return data as StrategicActionJob;
}

export async function ensureStrategicMonthlyCampaign(input: {
  strategic_node_id: string;
  planning_month: string;
  calendar_id?: string | null;
  name?: string;
}) {
  assertPlanningMonth(input.planning_month);
  const rpcArgs = input.calendar_id
    ? {
        p_strategic_node_id: input.strategic_node_id,
        p_planning_month: input.planning_month,
        p_calendar_id: input.calendar_id,
        p_name: input.name ?? null,
      }
    : {
        p_strategic_node_id: input.strategic_node_id,
        p_planning_month: input.planning_month,
        p_name: input.name ?? null,
      };
  const { data, error } = await db.rpc("ensure_strategic_monthly_campaign", rpcArgs);
  if (error) throw strategicSchemaError(error);

  const result = Array.isArray(data) ? data[0] : data;
  if (!result?.project_id) {
    throw new Error("Não foi possível garantir a campanha desta execução mensal.");
  }
  return result as {
    execution_id: string;
    project_id: string;
    project_name: string;
  };
}

export async function clearStrategicActionJob(
  nodeId: string,
  planningMonth: string,
  calendarId: string,
) {
  return upsertStrategicActionJob({
    strategic_node_id: nodeId,
    planning_month: planningMonth,
    calendar_id: calendarId,
    job_id: null,
  });
}

export async function deleteStrategicActionJob(id: string) {
  const { error } = await db.from("strategic_action_jobs").delete().eq("id", id);
  if (error) throw strategicSchemaError(error);
}

export async function reorderStrategicActionNodes(planId: string, orderedActionNodeIds: string[]) {
  const { data: nodes, error: fetchError } = await db
    .from("strategic_nodes")
    .select("id, type")
    .eq("plan_id", planId)
    .order("sort_order", { ascending: true });
  if (fetchError) throw strategicSchemaError(fetchError);

  const current = nodes ?? [];
  const actionIds = current.filter((node: { type: string }) => node.type === "action").map((node: { id: string }) => node.id);
  const ordered = [...orderedActionNodeIds];
  actionIds.forEach((id: string) => {
    if (!ordered.includes(id)) ordered.push(id);
  });

  let cursor = 0;
  const finalSequence = current.map((node: { id: string; type: string }) =>
    node.type === "action" ? ordered[cursor++] : node.id,
  );

  const results = await Promise.all(
    finalSequence.map((id: string, index: number) =>
      db.from("strategic_nodes").update({ sort_order: index }).eq("id", id),
    ),
  );

  const failed = results.find((result) => result.error);
  if (failed?.error) throw strategicSchemaError(failed.error);
}

export async function moveStrategicActionExecution(input: {
  executionId: string;
  targetNodeId: string;
  targetPlanningMonth: string;
  targetCalendarId: string;
}) {
  assertPlanningMonth(input.targetPlanningMonth);

  if (input.executionId.startsWith("legacy-")) {
    throw new Error("Esta execução ainda não virou calendário. Abra a ação para convertê-la antes de mover.");
  }

  const { data: row, error: rowError } = await db
    .from("strategic_action_jobs")
    .select("*")
    .eq("id", input.executionId)
    .maybeSingle();
  if (rowError) throw strategicSchemaError(rowError);
  if (!row) throw new Error("Não foi possível encontrar esta execução para mover.");

  const slotTaken = async (calendarId: string) => {
    const { data, error } = await db
      .from("strategic_action_jobs")
      .select("id")
      .eq("calendar_id", calendarId)
      .eq("planning_month", input.targetPlanningMonth)
      .neq("id", input.executionId)
      .maybeSingle();
    if (error) throw strategicSchemaError(error);
    return Boolean(data);
  };

  let resolvedCalendarId = input.targetCalendarId;
  if (await slotTaken(resolvedCalendarId)) {
    const { data: nodeCalendars, error: calendarsError } = await db
      .from("strategic_action_calendars")
      .select("id, name")
      .eq("strategic_node_id", input.targetNodeId)
      .order("sort_order", { ascending: true });
    if (calendarsError) throw strategicSchemaError(calendarsError);

    const calendars = (nodeCalendars ?? []) as Array<{ id: string; name?: string }>;
    let free: string | undefined;
    for (const calendar of calendars) {
      if (calendar.id === resolvedCalendarId) continue;
      if (!(await slotTaken(calendar.id))) {
        free = calendar.id;
        break;
      }
    }

    if (!free) {
      const existingNames = new Set(
        calendars.map((calendar) => String(calendar.name ?? "").toLowerCase()),
      );
      let n = (nodeCalendars?.length ?? 0) + 1;
      while (existingNames.has(`campanha extra ${n}`.toLowerCase())) n += 1;
      const created = await createStrategicActionCalendar({
        strategic_node_id: input.targetNodeId,
        name: `Campanha extra ${n}`,
        sort_order: n,
      });
      free = created.id;
    }
    resolvedCalendarId = free;
  }

  const target = {
    strategic_node_id: input.targetNodeId,
    planning_month: input.targetPlanningMonth,
    calendar_id: resolvedCalendarId,
  };

  const { data, error } = await db
    .from("strategic_action_jobs")
    .update(target)
    .eq("id", input.executionId)
    .select("*")
    .single();
  if (error) throw strategicSchemaError(error);

  if (row.job_id) {
    const { error: jobError } = await db
      .from("jobs")
      .update({ planning_month: target.planning_month, strategic_node_id: target.strategic_node_id })
      .eq("id", row.job_id);
    if (jobError) throw strategicSchemaError(jobError);
  }

  return data as StrategicActionJob;
}
