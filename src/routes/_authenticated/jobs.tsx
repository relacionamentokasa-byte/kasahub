import { createFileRoute } from "@tanstack/react-router";
import { useNavigate } from "@tanstack/react-router";
import { JobsBoard } from "@/components/jobs/JobsBoard";

export const Route = createFileRoute("/_authenticated/jobs")({
  head: () => ({ meta: [{ title: "Jobs — KASA HUB" }] }),
  validateSearch: (
    s: Record<string, unknown>,
  ): {
    openJobId?: string;
    jobId?: string;
    new?: true;
    clientId?: string;
    launchProductId?: string;
    title?: string;
    description?: string;
    dueDate?: string;
    editorialPostId?: string;
    coverUrl?: string;
    status?: string;
    responsibleId?: string;
    teamFilter?: string;
    focus?: "overdue" | "today" | "unassigned" | "checklist";
  } => ({
    openJobId: (s.openJobId as string) || (s.jobId as string) || undefined,
    jobId: (s.jobId as string) || undefined,
    new: s.new === "1" || s.new === true || s.new === "true" || undefined,
    clientId: (s.clientId as string) || undefined,
    launchProductId: (s.launchProductId as string) || undefined,
    title: (s.title as string) || undefined,
    description: (s.description as string) || undefined,
    dueDate: (s.dueDate as string) || undefined,
    editorialPostId: (s.editorialPostId as string) || undefined,
    coverUrl: (s.coverUrl as string) || undefined,
    status: (s.status as string) || undefined,
    responsibleId: (s.responsibleId as string) || undefined,
    teamFilter: (s.teamFilter as string) || undefined,
    focus: ["overdue", "today", "unassigned", "checklist"].includes(s.focus as string)
      ? (s.focus as "overdue" | "today" | "unassigned" | "checklist")
      : undefined,
  }),
  component: JobsRoute,
});

function JobsRoute() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  const handleCloseNew = () => {
    navigate({
      to: "/jobs",
      search: (prev: any) => {
        const next = { ...prev };
        delete next.new;
        delete next.title;
        delete next.description;
        delete next.dueDate;
        delete next.clientId;
        delete next.editorialPostId;
        delete next.coverUrl;
        return next;
      },
      replace: true,
    });
  };

  return (
    <div className="pb-20 md:pb-0 h-full">
      <JobsBoard
        title="Gestão de Jobs"
        eyebrow="Operação · Jobs"
        initialOpenId={search.openJobId}
        initialOpenNew={search.new}
        initialClientId={search.clientId}
        initialLaunchProductId={search.launchProductId}
        initialTitle={search.title}
        initialDescription={search.description}
        initialDueDate={search.dueDate}
        initialEditorialPostId={search.editorialPostId}
        initialCoverUrl={search.coverUrl}
        initialStatus={search.status}
        initialResponsibleId={search.responsibleId}
        initialTeamFilter={search.teamFilter ? search.teamFilter.split(",").filter(Boolean) : undefined}
        initialFocus={search.focus}
        onCloseNew={handleCloseNew}
      />
    </div>
  );
}
