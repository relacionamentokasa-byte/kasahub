import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchCalendarEvents, type CalendarEvent } from "@/lib/approvals-api";
import { Clock } from "lucide-react";

const KIND_LABEL: Record<string, string> = {
  meeting: "Reunião",
  task: "Tarefa",
  approval: "Aprovação",
  dme: "DME",
  deadline: "Prazo",
  other: "Evento",
};

interface Props {
  clientId?: string;
  filter?: string;
  onSelectEvent?: (e: CalendarEvent) => void;
}

export function CalendarList({ clientId, filter, onSelectEvent }: Props) {
  const { data: events = [], isLoading } = useQuery({
    queryKey: ["calendar-list", { clientId, filter }],
    queryFn: () => fetchCalendarEvents({ clientId }),
  });

  const filteredEvents = useMemo(() => {
    let list = events;
    if (filter && filter !== 'all') {
      list = events.filter(e => {
        if (filter === 'google') return (e as any).source === 'google';
        if (filter === 'system') return (e as any).source === 'system';
        return e.kind === filter;
      });
    }
    
    // Sort chronologically
    return [...list].sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
  }, [events, filter]);

  if (isLoading) {
    return (
      <div className="py-16 text-center text-sm text-muted-foreground">
        Carregando eventos...
      </div>
    );
  }

  if (filteredEvents.length === 0) {
    return (
      <div className="border-y border-dashed border-border py-16 text-center">
        <p className="text-sm text-muted-foreground">
          Nenhum evento encontrado para os filtros selecionados.
        </p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-border/70 border-y border-border/70">
      {filteredEvents.map((e) => {
        const date = new Date(e.starts_at);
        const isGoogle = (e as any).source === "google";
        const kindLabel = isGoogle
          ? "Google Calendar"
          : KIND_LABEL[e.kind] || KIND_LABEL.other;

        return (
          <button
            key={e.id}
            type="button"
            onClick={() => onSelectEvent?.(e)}
            className="group grid w-full grid-cols-[4.5rem_minmax(0,1fr)] gap-4 px-1 py-4 text-left transition-colors hover:bg-muted/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary sm:grid-cols-[5.5rem_minmax(0,1fr)] sm:gap-6"
          >
            <div className="border-r border-border/60 pr-4 text-right sm:pr-5">
              <p className="text-[11px] font-medium capitalize text-muted-foreground">
                {date.toLocaleDateString("pt-BR", { weekday: "short" })}
              </p>
              <p className="mt-1 font-display text-xl font-semibold leading-none text-foreground">
                {date.getDate()}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {date.toLocaleDateString("pt-BR", { month: "short" })}
              </p>
            </div>

            <div className="min-w-0">
              <div className="flex items-start justify-between gap-3">
                <h4 className="min-w-0 truncate text-[15px] font-medium text-foreground transition-colors group-hover:text-primary sm:text-base">
                  {e.title}
                </h4>
                <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock className="size-3.5" aria-hidden="true" />
                  {date.toLocaleTimeString("pt-BR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>

              <div className="mt-1.5 flex items-center gap-2 text-xs text-muted-foreground">
                <span
                  className={`size-1.5 rounded-full ${isGoogle ? "bg-sky-500" : "bg-primary"}`}
                  aria-hidden="true"
                />
                <span>{kindLabel}</span>
              </div>

              {e.description && (
                <p className="mt-2 line-clamp-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  {e.description}
                </p>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
