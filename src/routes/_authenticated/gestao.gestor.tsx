import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FolderKanban,
  MessageSquareText,
  Plus,
  Send,
  UsersRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { enviarNotificacaoMultipla } from "@/lib/notifications-api";
import { useCurrentUser } from "@/hooks/use-current-user";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { isManagerPanelUser } from "@/lib/manager-access";

export const Route = createFileRoute("/_authenticated/gestao/gestor")({
  head: () => ({
    meta: [
      { title: "Painel do Gestor — KASA HUB" },
      {
        name: "description",
        content: "Visão operacional de projetos, prazos, equipe e recados da KASA.",
      },
    ],
  }),
  component: GestorPage,
});

type JobRow = {
  id: string;
  title: string;
  due_date: string | null;
  done_at: string | null;
  status: string | null;
  main_responsible_id: string | null;
  assignee_id: string | null;
  freelancer_id: string | null;
  custom_fields: Record<string, unknown> | null;
  project_id: string;
  projects: { id: string; name: string } | null;
  clients: { name: string | null; company: string | null } | null;
};

type ProjectRow = {
  id: string;
  name: string;
  status: string | null;
  total_jobs: number | null;
  completed_jobs: number | null;
  clients: { name: string | null; company: string | null; logo_url: string | null } | null;
};

type TeamMember = {
  id: string;
  display_name: string | null;
  full_name: string | null;
  avatar_url: string | null;
  job_title: string | null;
  status: string | null;
};

type Freelancer = {
  id: string;
  name: string;
  photo_url: string | null;
  status: string | null;
};

type ChecklistAssignment = {
  id: string;
  job_id: string;
  content: string;
  done: boolean;
  partner_id: string | null;
  responsible_id: string | null;
};

type NotificationRow = {
  id: string;
  titulo: string;
  mensagem: string;
  created_at: string | null;
};

const activeStatuses = new Set(["not_started", "in_progress", "review", "paused", "awaiting_post"]);

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function weekEndIso() {
  const date = new Date();
  const day = date.getDay();
  const daysUntilSunday = day === 0 ? 0 : 7 - day;
  date.setDate(date.getDate() + daysUntilSunday);
  return date.toISOString().slice(0, 10);
}

function formatDate(value: string | null) {
  if (!value) return "Sem prazo";
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(
    new Date(`${value}T12:00:00`),
  );
}

function memberName(member?: TeamMember) {
  return member?.display_name || member?.full_name || "Sem responsável";
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function GestorPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: { user } = {}, isLoading: userLoading } = useCurrentUser();
  const allowed = isManagerPanelUser(user?.email);

  useEffect(() => {
    if (!userLoading && user && !allowed) {
      navigate({ to: "/dashboard", replace: true });
    }
  }, [userLoading, user, allowed, navigate]);

  const [recadoOpen, setRecadoOpen] = useState(false);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [selectedCapacityMember, setSelectedCapacityMember] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");

  const { data: jobs = [], isLoading: jobsLoading } = useQuery({
    queryKey: ["manager", "jobs"],
    queryFn: async (): Promise<JobRow[]> => {
      const pageSize = 1000;
      const rows: JobRow[] = [];
      for (let from = 0; ; from += pageSize) {
        const { data, error } = await supabase
          .from("jobs")
          .select("id, title, due_date, done_at, status, main_responsible_id, assignee_id, freelancer_id, custom_fields, project_id, projects(id, name), clients(name, company)")
          .order("due_date", { ascending: true, nullsFirst: false })
          .range(from, from + pageSize - 1);
        if (error) throw error;
        const page = (data ?? []) as unknown as JobRow[];
        rows.push(...page);
        if (page.length < pageSize) break;
      }
      return rows;
    },
    staleTime: 60_000,
  });

  const { data: projects = [], isLoading: projectsLoading } = useQuery({
    queryKey: ["manager", "projects"],
    queryFn: async (): Promise<ProjectRow[]> => {
      const { data, error } = await supabase
        .from("projects")
        .select("id, name, status, total_jobs, completed_jobs, clients(name, company, logo_url)")
        .neq("status", "archived")
        .order("updated_at", { ascending: false })
        .limit(8);
      if (error) throw error;
      return (data ?? []) as unknown as ProjectRow[];
    },
    staleTime: 60_000,
  });

  const { data: team = [], isLoading: teamLoading } = useQuery({
    queryKey: ["manager", "team"],
    queryFn: async (): Promise<TeamMember[]> => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, full_name, avatar_url, job_title, status")
        .order("display_name", { ascending: true })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as TeamMember[];
    },
    staleTime: 5 * 60_000,
  });

  const { data: freelancers = [], isLoading: freelancersLoading } = useQuery({
    queryKey: ["manager", "freelancers"],
    queryFn: async (): Promise<Freelancer[]> => {
      const pageSize = 1000;
      const rows: Freelancer[] = [];
      for (let from = 0; ; from += pageSize) {
        const { data, error } = await supabase
          .from("partners")
          .select("id, name, photo_url, status")
          .eq("type", "freelancer")
          .order("name", { ascending: true })
          .range(from, from + pageSize - 1);
        if (error) throw error;
        const page = (data ?? []) as Freelancer[];
        rows.push(...page);
        if (page.length < pageSize) break;
      }
      return rows;
    },
    staleTime: 5 * 60_000,
  });

  const { data: creativeAssignments = [], isLoading: creativeAssignmentsLoading } = useQuery({
    queryKey: ["manager", "creative-assignments", jobs.map((job) => job.id).join(",")],
    enabled: jobs.length > 0,
    queryFn: async (): Promise<ChecklistAssignment[]> => {
      const { data, error } = await supabase
        .from("job_checklist")
        .select("id, job_id, content, done, partner_id, responsible_id")
        .in("job_id", jobs.map((job) => job.id));
      if (error) throw error;
      return (data ?? []) as ChecklistAssignment[];
    },
    staleTime: 60_000,
  });

  const { data: recentRecados = [] } = useQuery({
    queryKey: ["manager", "recent-recados", user?.id],
    enabled: !!user?.id,
    queryFn: async (): Promise<NotificationRow[]> => {
      const { data, error } = await supabase
        .from("notificacoes")
        .select("id, titulo, mensagem, created_at")
        .eq("tipo", "recado-gestor")
        .order("created_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      return (data ?? []) as NotificationRow[];
    },
    staleTime: 30_000,
  });

  const sendRecado = useMutation({
    mutationFn: async () => {
      if (!title.trim() || !message.trim()) throw new Error("Preencha o título e a mensagem.");
      const recipients = selectedMembers.length > 0 ? selectedMembers : team.filter((member) => member.id !== user?.id).map((member) => member.id);
      if (recipients.length === 0) throw new Error("Não há destinatários disponíveis.");
      await enviarNotificacaoMultipla(recipients, title.trim(), message.trim(), "recado-gestor", "/gestao/gestor");
    },
    onSuccess: () => {
      toast.success("Recado enviado para a equipe.");
      setTitle("");
      setMessage("");
      setSelectedMembers([]);
      setRecadoOpen(false);
      queryClient.invalidateQueries({ queryKey: ["manager", "recent-recados"] });
    },
    onError: (error: Error) => toast.error(error.message || "Não foi possível enviar o recado."),
  });

  const metrics = useMemo(() => {
    const today = todayIso();
    const active = jobs.filter((job) => !job.done_at && (!job.status || activeStatuses.has(job.status)));
    const overdue = active.filter((job) => !!job.due_date && job.due_date < today);
    const dueToday = active.filter((job) => job.due_date === today);
    const unassigned = active.filter((job) => !job.main_responsible_id && !job.assignee_id);
    return { active: active.length, overdue, dueToday, unassigned };
  }, [jobs]);

  const attentionJobs = useMemo(
    () => [...metrics.overdue, ...metrics.dueToday, ...metrics.unassigned.filter((job) => !metrics.overdue.includes(job))].slice(0, 7),
    [metrics],
  );

  const teamById = useMemo(() => new Map(team.map((member) => [member.id, member])), [team]);
  const freelancerById = useMemo(() => new Map(freelancers.map((freelancer) => [freelancer.id, freelancer])), [freelancers]);

  const stepDueDate = (assignment: ChecklistAssignment) => {
    const job = jobs.find((item) => item.id === assignment.job_id);
    const dueDates = job?.custom_fields && typeof job.custom_fields === "object"
      ? (job.custom_fields as { checklist_due_dates?: Record<string, string> }).checklist_due_dates
      : undefined;
    return dueDates?.[assignment.id] ?? null;
  };

  const operationMembers = useMemo(() => {
    const today = todayIso();
    const endOfWeek = weekEndIso();
    const activeJobIds = new Set(
      jobs
        .filter((job) => !job.done_at && (!job.status || activeStatuses.has(job.status)))
        .map((job) => job.id),
    );
    const memberIds = new Set<string>();
    jobs.forEach((job) => {
      const id = job.main_responsible_id || job.assignee_id;
      if (id) memberIds.add(id);
    });
    creativeAssignments.forEach((assignment) => {
      if (assignment.responsible_id) memberIds.add(assignment.responsible_id);
    });

    return [...memberIds]
      .map((id) => {
        const internal = teamById.get(id);
        const activeJobs = jobs.filter((job) => {
          if (job.done_at || (job.status && !activeStatuses.has(job.status))) return false;
          return (job.main_responsible_id || job.assignee_id) === id;
        });
        const pendingSteps = creativeAssignments.filter(
          (assignment) => assignment.responsible_id === id && activeJobIds.has(assignment.job_id) && !assignment.done,
        );
        const overdueJobIds = new Set(
          activeJobs
            .filter((job) => !!job.due_date && job.due_date < today)
            .map((job) => job.id),
        );
        const dueThisWeekJobIds = new Set(
          activeJobs
            .filter((job) => !!job.due_date && job.due_date >= today && job.due_date <= endOfWeek)
            .map((job) => job.id),
        );
        pendingSteps.forEach((assignment) => {
          const due = stepDueDate(assignment);
          if (!due) return;
          if (due < today) overdueJobIds.add(assignment.job_id);
          if (due >= today && due <= endOfWeek) dueThisWeekJobIds.add(assignment.job_id);
        });
        const overdue = overdueJobIds.size;
        const dueThisWeek = dueThisWeekJobIds.size;
        const creativeSteps = pendingSteps.length;
        return {
          id,
          name: internal ? memberName(internal) : "Responsável interno",
          avatarUrl: internal?.avatar_url || null,
          kind: "Responsável final",
          active: activeJobs.length,
          overdue,
          dueThisWeek,
          creativeSteps,
        };
      })
      .sort((a, b) => b.overdue - a.overdue || b.active - a.active);
  }, [creativeAssignments, jobs, teamById]);

  const creativeMembers = useMemo(() => {
    const today = todayIso();
    const endOfWeek = weekEndIso();
    const byFreelancer = new Map<string, { active: number; overdue: number; dueThisWeek: number; steps: number; jobs: Set<string> }>();
    const activeJobIds = new Set(
      jobs
        .filter((job) => !job.done_at && (!job.status || activeStatuses.has(job.status)))
        .map((job) => job.id),
    );
    const addAssignment = (partnerId: string, jobId: string) => {
      if (!activeJobIds.has(jobId)) return;
      const job = jobs.find((item) => item.id === jobId);
      const current = byFreelancer.get(partnerId) ?? {
        active: 0,
        overdue: 0,
        dueThisWeek: 0,
        steps: 0,
        jobs: new Set<string>(),
      };
      if (!current.jobs.has(jobId)) {
        current.jobs.add(jobId);
        current.active += 1;
      }
      byFreelancer.set(partnerId, current);
    };

    const markStepTiming = (partnerId: string, assignment: ChecklistAssignment) => {
      if (assignment.done || !activeJobIds.has(assignment.job_id)) return;
      const due = stepDueDate(assignment);
      const current = byFreelancer.get(partnerId);
      if (!current || !due) return;
      if (due < today) current.overdue += 1;
      if (due >= today && due <= endOfWeek) current.dueThisWeek += 1;
    };

    creativeAssignments.forEach((assignment) => {
      if (assignment.partner_id) {
        addAssignment(assignment.partner_id, assignment.job_id);
        if (!assignment.done && activeJobIds.has(assignment.job_id)) {
          const current = byFreelancer.get(assignment.partner_id);
          if (current) current.steps += 1;
          markStepTiming(assignment.partner_id, assignment);
        }
      }
    });
    jobs.forEach((job) => {
      if (job.freelancer_id) addAssignment(job.freelancer_id, job.id);
    });

    return [...byFreelancer.entries()]
      .map(([id, counts]) => ({
        id,
        name: freelancerById.get(id)?.name || "Freelancer",
        avatarUrl: freelancerById.get(id)?.photo_url || null,
        kind: "Participação criativa",
        active: counts.active,
        overdue: counts.overdue,
        dueThisWeek: counts.dueThisWeek,
        creativeSteps: counts.steps,
      }))
      .sort((a, b) => b.overdue - a.overdue || b.active - a.active);
  }, [creativeAssignments, freelancerById, jobs]);

  const capacityMemberCount = operationMembers.length + creativeMembers.length;
  const selectedCapacityMemberData = [...operationMembers, ...creativeMembers].find((member) => member.id === selectedCapacityMember) ?? null;
  const selectedCapacityJobs = selectedCapacityMemberData
    ? jobs.filter((job) => {
        if (job.done_at || (job.status && !activeStatuses.has(job.status))) return false;
        const ownsJob = (job.main_responsible_id || job.assignee_id) === selectedCapacityMember;
        const hasCreativeAssignment = creativeAssignments.some((assignment) =>
          assignment.job_id === job.id &&
          !assignment.done &&
          (assignment.responsible_id === selectedCapacityMember || assignment.partner_id === selectedCapacityMember),
        );
        return ownsJob || hasCreativeAssignment;
      }).sort((a, b) => {
        const aOverdue = a.due_date && a.due_date < todayIso();
        const bOverdue = b.due_date && b.due_date < todayIso();
        return Number(bOverdue) - Number(aOverdue) || (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999");
      })
    : [];

  const jobAssignmentsById = useMemo(() => {
    const assignments = new Map<string, string[]>();
    const addAssignment = (jobId: string, partnerId: string) => {
      const name = freelancerById.get(partnerId)?.name;
      if (!name) return;
      const current = assignments.get(jobId) ?? [];
      if (!current.includes(name)) current.push(name);
      assignments.set(jobId, current);
    };
    creativeAssignments.forEach((assignment) => {
      if (assignment.partner_id) addAssignment(assignment.job_id, assignment.partner_id);
    });
    jobs.forEach((job) => {
      if (job.freelancer_id) addAssignment(job.id, job.freelancer_id);
    });
    return assignments;
  }, [creativeAssignments, freelancerById, jobs]);

  const isManagerLoading = jobsLoading || teamLoading || freelancersLoading || creativeAssignmentsLoading;

  if (userLoading || !allowed) {
    return (
      <div className="flex min-h-full items-center justify-center bg-background p-8">
        <Skeleton className="h-10 w-56" />
      </div>
    );
  }

  return (
    <div className="min-h-full bg-background">
      <div className="mx-auto w-full max-w-[1500px] px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1 text-xs font-medium text-primary">Gestão da operação</p>
            <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">Painel do gestor</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">O que precisa de decisão, acompanhamento ou comunicação hoje.</p>
          </div>
          <Button onClick={() => setRecadoOpen((open) => !open)} className="w-full gap-2 sm:w-auto">
            {recadoOpen ? <X className="size-4" /> : <MessageSquareText className="size-4" />}
            {recadoOpen ? "Fechar recado" : "Enviar recado"}
          </Button>
        </header>

        {recadoOpen && (
          <Card className="mb-6 border-primary/20 bg-primary/[0.03]">
            <CardHeader className="pb-3"><CardTitle className="text-base">Novo recado para a equipe</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-[1fr_1fr]">
                <div className="space-y-2"><Label htmlFor="recado-title">Título</Label><Input id="recado-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ex.: Prioridade da semana" /></div>
                <div className="space-y-2"><Label>Destinatários <span className="text-muted-foreground">(opcional)</span></Label>
                  <div className="flex max-h-24 flex-wrap gap-2 overflow-y-auto rounded-md border p-2">
                    {team.filter((member) => member.id !== user?.id).map((member) => {
                      const selected = selectedMembers.includes(member.id);
                      return <button type="button" key={member.id} onClick={() => setSelectedMembers((current) => selected ? current.filter((id) => id !== member.id) : [...current, member.id])} className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${selected ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground"}`}>{memberName(member)}</button>;
                    })}
                    {team.length <= 1 && <span className="text-xs text-muted-foreground">Nenhum outro membro encontrado.</span>}
                  </div>
                </div>
              </div>
              <div className="space-y-2"><Label htmlFor="recado-message">Mensagem</Label><Textarea id="recado-message" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Escreva um recado objetivo para a equipe..." rows={3} /></div>
              <div className="flex justify-end"><Button onClick={() => sendRecado.mutate()} disabled={sendRecado.isPending} className="gap-2"><Send className="size-4" />{sendRecado.isPending ? "Enviando..." : "Enviar recado"}</Button></div>
            </CardContent>
          </Card>
        )}

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard icon={ClipboardList} label="Jobs em andamento" value={metrics.active} tone="primary" loading={jobsLoading} href="/jobs?status=active" />
          <MetricCard icon={AlertTriangle} label="Jobs atrasados" value={metrics.overdue.length} tone="warning" loading={jobsLoading} href="/jobs?focus=overdue" />
          <MetricCard icon={Clock3} label="Vencem hoje" value={metrics.dueToday.length} tone="neutral" loading={jobsLoading} href="/jobs?focus=today" />
          <MetricCard icon={UsersRound} label="Sem responsável" value={metrics.unassigned.length} tone="danger" loading={jobsLoading} href="/jobs?focus=unassigned" />
        </section>

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
          <div className="space-y-6">
            <Card id="atencao">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3"><CardTitle className="text-base">Minha atenção</CardTitle><Badge variant="secondary">{attentionJobs.length} itens</Badge></CardHeader>
              <CardContent>
                {jobsLoading ? <LoadingRows /> : attentionJobs.length === 0 ? <EmptyState icon={CheckCircle2} text="Nenhum bloqueio prioritário encontrado." /> : <div className="divide-y divide-border/60">{attentionJobs.map((job) => <AttentionRow key={job.id} job={job} teamById={teamById} creativeNames={jobAssignmentsById.get(job.id) ?? []} />)}</div>}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3"><CardTitle className="text-base">Projetos em andamento</CardTitle><Link to="/projetos" className="flex items-center gap-1 text-xs text-primary hover:underline">Ver projetos <ArrowRight className="size-3" /></Link></CardHeader>
              <CardContent>{projectsLoading ? <LoadingRows /> : projects.length === 0 ? <EmptyState icon={FolderKanban} text="Nenhum projeto ativo encontrado." /> : <div className="grid gap-3 md:grid-cols-2">{projects.map((project) => <ProjectRow key={project.id} project={project} />)}</div>}</CardContent>
            </Card>
          </div>

          <aside className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3"><div><CardTitle className="text-base">Capacidade da equipe</CardTitle><p className="mt-1 text-xs text-muted-foreground">Carga atual por responsabilidade e participação criativa.</p></div><Link to="/jobs" className="shrink-0 text-xs text-primary hover:underline">Abrir jobs</Link></CardHeader>
              <CardContent>{isManagerLoading ? <LoadingRows /> : capacityMemberCount === 0 ? <EmptyState icon={CheckCircle2} text="Nenhuma atribuição ativa encontrada." /> : <div className="space-y-5"><div><p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Responsabilidade final</p><div className="space-y-3">{operationMembers.slice(0, 8).map((member) => <CapacityMemberRow key={member.id} member={member} selected={selectedCapacityMember === member.id} onClick={() => setSelectedCapacityMember(selectedCapacityMember === member.id ? null : member.id)} />)}</div></div>{creativeMembers.length > 0 && <div className="border-t pt-4"><p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Participação criativa · freelancers</p><div className="space-y-3">{creativeMembers.slice(0, 5).map((member) => <CapacityMemberRow key={member.id} member={member} selected={selectedCapacityMember === member.id} onClick={() => setSelectedCapacityMember(selectedCapacityMember === member.id ? null : member.id)} />)}</div></div>}{selectedCapacityMemberData && <div className="border-t pt-4"><div className="mb-3 flex items-center justify-between"><div><p className="text-sm font-medium">Jobs de {selectedCapacityMemberData.name}</p><p className="text-xs text-muted-foreground">{selectedCapacityJobs.length} {selectedCapacityJobs.length === 1 ? "item ativo" : "itens ativos"}</p></div><button type="button" className="text-xs text-muted-foreground hover:text-foreground" onClick={() => setSelectedCapacityMember(null)}>Fechar</button></div>{selectedCapacityJobs.length === 0 ? <p className="text-xs text-muted-foreground">Nenhum job ativo encontrado.</p> : <div className="space-y-2">{selectedCapacityJobs.map((job) => <Link key={job.id} to="/jobs" search={{ jobId: job.id }} className="block rounded-lg border border-border/60 p-2.5 transition-colors hover:bg-muted/50"><div className="flex items-start justify-between gap-2"><p className="min-w-0 truncate text-xs font-medium">{job.title}</p><span className={`shrink-0 text-[10px] font-medium ${job.due_date && job.due_date < todayIso() ? "text-rose-600" : "text-muted-foreground"}`}>{job.due_date && job.due_date < todayIso() ? "Atrasado" : formatDate(job.due_date)}</span></div><p className="mt-1 truncate text-[11px] text-muted-foreground">{job.clients?.company || job.clients?.name || job.projects?.name || "Sem projeto"}</p></Link>)}</div>}</div>}</div>}</CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3"><CardTitle className="text-base">Recados recentes</CardTitle><Button variant="ghost" size="icon" className="size-8" onClick={() => setRecadoOpen(true)} aria-label="Novo recado"><Plus className="size-4" /></Button></CardHeader>
              <CardContent>{recentRecados.length === 0 ? <EmptyState icon={MessageSquareText} text="Nenhum recado enviado por aqui ainda." /> : <div className="space-y-4">{recentRecados.map((recado) => <div key={recado.id} className="border-l-2 border-primary/30 pl-3"><p className="text-sm font-medium">{recado.titulo}</p><p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{recado.mensagem}</p><p className="mt-1 text-[11px] text-muted-foreground">{recado.created_at ? new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(recado.created_at)) : "Agora"}</p></div>)}</div>}</CardContent>
            </Card>

            <Card className="bg-muted/30"><CardContent className="flex items-start gap-3 p-4"><CalendarDays className="mt-0.5 size-5 shrink-0 text-primary" /><div><p className="text-sm font-medium">Agenda e prazos</p><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{metrics.dueToday.length ? `${metrics.dueToday.length} ${metrics.dueToday.length === 1 ? "entrega vence" : "entregas vencem"} hoje.` : "Nenhuma entrega vence hoje."} Consulte a agenda para organizar a semana.</p><Link to="/calendario" className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">Abrir agenda <ArrowRight className="size-3" /></Link></div></CardContent></Card>
          </aside>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ icon: Icon, label, value, tone, loading, href }: { icon: typeof ClipboardList; label: string; value: number; tone: "primary" | "warning" | "neutral" | "danger"; loading: boolean; href?: string }) {
  const color = { primary: "text-primary bg-primary/10", warning: "text-amber-600 bg-amber-500/10", neutral: "text-sky-600 bg-sky-500/10", danger: "text-rose-600 bg-rose-500/10" }[tone];
  const content = <CardContent className="flex items-center gap-3 p-4"><div className={`grid size-10 shrink-0 place-items-center rounded-xl ${color}`}><Icon className="size-5" /></div><div><p className="text-xs text-muted-foreground">{label}</p>{loading ? <Skeleton className="mt-1 h-7 w-10" /> : <p className="font-display text-2xl font-semibold">{value}</p>}</div></CardContent>;
  return href ? <a href={href} className="block transition-transform hover:-translate-y-0.5">{content}</a> : content;
}

function CapacityMemberRow({ member, selected, onClick }: { member: { id: string; name: string; avatarUrl: string | null; kind: string; active: number; overdue: number; dueThisWeek: number; creativeSteps: number }; selected: boolean; onClick: () => void }) {
  const load = member.overdue >= 3 || member.active >= 8 ? "Sobrecarga" : member.overdue > 0 || member.active >= 5 ? "Atenção" : "Normal";
  const loadClass = load === "Sobrecarga" ? "bg-rose-500" : load === "Atenção" ? "bg-amber-500" : "bg-emerald-500";
  const loadTextClass = load === "Sobrecarga" ? "text-rose-700 dark:text-rose-300" : load === "Atenção" ? "text-amber-700 dark:text-amber-300" : "text-emerald-700 dark:text-emerald-300";
  return (
    <div
      className={`cursor-pointer rounded-lg border-b border-border/50 pb-3 last:border-0 last:pb-0 ${selected ? "bg-muted/50" : "hover:bg-muted/30"}`}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick();
        }
      }}
      role="button"
      tabIndex={0}
      aria-expanded={selected}
      aria-label={`Ver jobs de ${member.name}`}
    >
      <div className="flex items-center gap-3 px-2 pt-2">
        <Avatar className="size-9 shrink-0">
          <AvatarImage src={member.avatarUrl ?? undefined} />
          <AvatarFallback className="text-[10px]">{initials(member.name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <p className="truncate text-sm font-medium">{member.name}</p>
            <span className={`size-1.5 shrink-0 rounded-full ${loadClass}`} aria-hidden="true" />
            <span className={`shrink-0 text-[11px] font-medium ${loadTextClass}`}>{load}</span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{member.kind}</p>
        </div>
      </div>
      <div className="ml-12 mt-2 grid grid-cols-3 gap-2 text-[11px]">
        <CapacityMetric value={member.active} label="ativos" />
        <CapacityMetric value={member.overdue} label="atrasados" emphasized={member.overdue > 0} />
        <CapacityMetric value={member.dueThisWeek} label="esta semana" />
      </div>
      {member.creativeSteps > 0 && (
        <p className="ml-12 mt-2 text-[11px] text-muted-foreground">
          {member.creativeSteps} etapa{member.creativeSteps === 1 ? "" : "s"} de execução pendente{member.creativeSteps === 1 ? "" : "s"}
        </p>
      )}
    </div>
  );
}

function CapacityMetric({ value, label, emphasized = false }: { value: number; label: string; emphasized?: boolean }) {
  return (
    <div className="min-w-0">
      <p className={`font-display text-base font-semibold leading-none ${emphasized ? "text-amber-600 dark:text-amber-400" : "text-foreground"}`}>{value}</p>
      <p className="mt-1 truncate text-muted-foreground">{label}</p>
    </div>
  );
}

function AttentionRow({ job, teamById, creativeNames = [] }: { job: JobRow; teamById: Map<string, TeamMember>; creativeNames?: string[] }) {
  const today = todayIso();
  const overdue = !!job.due_date && job.due_date < today;
  const member = teamById.get(job.main_responsible_id || job.assignee_id || "");
  const clientName = job.clients?.company || job.clients?.name || "Cliente não informado";
  return (
    <Link
      to="/jobs"
      search={{ jobId: job.id } as never}
      className="flex min-w-0 items-start gap-3 py-3 first:pt-0 last:pb-0 hover:bg-muted/30"
    >
      <div
        className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg ${
          overdue ? "bg-amber-500/10 text-amber-600" : "bg-muted text-muted-foreground"
        }`}
      >
        <AlertTriangle className="size-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{job.title}</p>
        <p className="truncate text-xs text-muted-foreground">
          {clientName} · {job.projects?.name || "Sem projeto"}
        </p>
        <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:hidden">
          <span className={`font-medium ${overdue ? "text-amber-600" : "text-muted-foreground"}`}>
            {overdue ? "Atrasado" : job.due_date === today ? "Hoje" : "Sem prazo"}
          </span>
          <span className="text-muted-foreground">{formatDate(job.due_date)}</span>
          <span className="text-muted-foreground">·</span>
          <span className="min-w-0 truncate text-muted-foreground">
            Resp.: {memberName(member)}
          </span>
          {creativeNames.length > 0 && (
            <>
              <span className="text-muted-foreground">·</span>
              <span className="min-w-0 truncate text-muted-foreground">
                Criativo: {creativeNames.join(", ")}
              </span>
            </>
          )}
        </div>
      </div>
      <div className="hidden shrink-0 text-right sm:block">
        <p className={`text-xs font-medium ${overdue ? "text-amber-600" : "text-muted-foreground"}`}>
          {overdue ? "Atrasado" : job.due_date === today ? "Hoje" : "Sem prazo"}
        </p>
        <p className="text-[11px] text-muted-foreground">
          {formatDate(job.due_date)} · Resp. final: {memberName(member)}
          {creativeNames.length > 0 ? ` · Criativo: ${creativeNames.join(", ")}` : ""}
        </p>
      </div>
      <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}

function ProjectRow({ project }: { project: ProjectRow }) {
  const total = project.total_jobs ?? 0;
  const completed = project.completed_jobs ?? 0;
  const progress = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;
  const clientName = project.clients?.company || project.clients?.name || "Sem cliente";

  return (
    <Link
      to="/projetos/$projectId"
      params={{ projectId: project.id }}
      className="group flex min-w-0 gap-3 border-b border-border/60 py-3 first:pt-0 last:border-0 last:pb-0"
    >
      <Avatar className="size-10 shrink-0 rounded-lg">
        <AvatarImage src={project.clients?.logo_url ?? undefined} alt="" className="object-cover" />
        <AvatarFallback className="rounded-lg bg-primary/10 text-xs font-semibold text-primary">
          {initials(clientName)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-muted-foreground">{clientName}</p>
            <p className="mt-0.5 line-clamp-2 text-sm font-medium group-hover:text-primary">{project.name}</p>
          </div>
          <span className="shrink-0 font-display text-lg font-semibold leading-none">{progress}%</span>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="shrink-0 text-[11px] text-muted-foreground">{completed}/{total} jobs</p>
        </div>
      </div>
    </Link>
  );
}

function LoadingRows() { return <div className="space-y-3"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-4/5" /></div>; }
function EmptyState({ icon: Icon, text }: { icon: typeof CheckCircle2; text: string }) { return <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground"><Icon className="size-4 shrink-0" />{text}</div>; }
