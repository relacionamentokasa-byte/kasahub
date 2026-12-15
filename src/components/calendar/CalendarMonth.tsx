import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchCalendarEvents, type CalendarEvent } from "@/lib/approvals-api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { 
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const KIND_COLOR: Record<string, string> = {
  meeting: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30",
  task: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  approval: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30",
  dme: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30",
  deadline: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30",
  google: "bg-sky-400/10 text-sky-600 dark:text-sky-400 border-sky-400/30 ring-1 ring-sky-400/20",
  other: "bg-muted text-muted-foreground border-border/80",
};

const KIND_LABEL: Record<string, string> = {
  meeting: "Reunião",
  task: "Job",
  approval: "Aprovação",
  dme: "Demanda Extra",
  deadline: "Financeiro/Prazo",
  google: "Google Calendar",
  other: "Outro",
};

interface Props {
  clientId?: string;
  filter?: string;
  onSelectEvent?: (e: CalendarEvent) => void;
}

export function CalendarMonth({ clientId, filter, onSelectEvent }: Props) {
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    d.setDate(1);
    d.setHours(0, 0, 0, 0);
    return d;
  });

  const { from, to } = useMemo(() => {
    const start = new Date(cursor);
    start.setDate(1 - start.getDay());
    const end = new Date(start);
    end.setDate(end.getDate() + 42);
    return { from: start.toISOString(), to: end.toISOString() };
  }, [cursor]);

  const { data: events = [] } = useQuery({
    queryKey: ["calendar", { clientId, from, to, filter }],
    queryFn: () => fetchCalendarEvents({ clientId, from, to }),
    refetchOnWindowFocus: true,
    staleTime: 0,
  });

  const filteredEvents = useMemo(() => {
    if (!filter || filter === 'all') return events;
    return events.filter(e => {
      if (filter === 'google') return (e as any).source === 'google';
      if (filter === 'system') return (e as any).source === 'system';
      return e.kind === filter;
    });
  }, [events, filter]);

  const eventsByDay = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    for (const e of filteredEvents) {
      const k = new Date(e.starts_at).toDateString();
      (map[k] ||= []).push(e);
    }
    return map;
  }, [filteredEvents]);

  const days: Date[] = useMemo(() => {
    const start = new Date(from);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      return d;
    });
  }, [from]);

  const monthLabel = cursor.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const today = new Date().toDateString();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-border/70 bg-card px-4 py-4 shadow-xs sm:px-5">
        <div>
          <p className="mb-1 text-[10px] font-mono-kasa uppercase tracking-[0.16em] text-muted-foreground">Agenda da equipe</p>
          <h3 className="font-display text-2xl font-bold capitalize tracking-tight text-foreground sm:text-3xl">{monthLabel}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{filteredEvents.length} compromisso{filteredEvents.length === 1 ? "" : "s"} neste período</p>
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-border/70 bg-background p-1 shadow-xs">
          <Button variant="ghost" size="icon" className="size-8 rounded-lg" aria-label="Mês anterior" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}>
            <ChevronLeft className="size-4" />
          </Button>
          <Button variant="ghost" size="sm" className="h-8 rounded-lg px-3 text-xs font-semibold" onClick={() => { const d = new Date(); d.setDate(1); setCursor(d); }}>Hoje</Button>
          <Button variant="ghost" size="icon" className="size-8 rounded-lg" aria-label="Próximo mês" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}>
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border/80 bg-border/70 shadow-xs">
        <div className="grid min-w-[760px] grid-cols-7 gap-px">
          {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d, i) => (
            <div key={d} className={cn("bg-muted/70 px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground", i === 0 || i === 6 ? "text-muted-foreground/60" : "")}>
              {d}
            </div>
          ))}
          {days.map((d, i) => {
            const inMonth = d.getMonth() === cursor.getMonth();
            const isToday = d.toDateString() === today;
            const dayEvents = eventsByDay[d.toDateString()] || [];
            return (
              <div key={i} className={cn("group min-h-[140px] bg-card p-2.5 transition-colors hover:bg-muted/20", !inMonth && "bg-muted/10", isToday && "bg-primary/[0.035] ring-1 ring-inset ring-primary/40")}>
                <div className="mb-2 flex items-center justify-between">
                  <span className={cn("flex size-7 items-center justify-center rounded-full text-xs font-semibold", isToday ? "bg-primary text-primary-foreground shadow-sm" : inMonth ? "text-foreground" : "text-muted-foreground/40")}>
                    {d.getDate()}
                  </span>
                  {dayEvents.length > 0 && <span className="text-[9px] text-muted-foreground/60">{dayEvents.length}</span>}
                </div>
                <div className="flex flex-col gap-1.5">
                  {dayEvents.slice(0, 4).map((e) => {
                    const time = new Date(e.starts_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
                    return (
                      <TooltipProvider key={e.id}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button onClick={() => onSelectEvent?.(e)} className={cn(
                              "w-full truncate border-l-2 px-1.5 py-1 text-left text-[10px] leading-tight text-foreground/80 transition-colors hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary",
                              (e as any).source === "google"
                                ? "border-sky-500 bg-sky-500/10"
                                : e.kind === "task"
                                  ? "border-emerald-500 bg-emerald-500/10"
                                  : e.kind === "deadline"
                                    ? "border-rose-500 bg-rose-500/10"
                                    : "border-primary bg-primary/10",
                            )}>
                              <span className="mr-1 text-[9px] text-muted-foreground">{time}</span>{e.title}
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side="right" className="max-w-xs border-border bg-card text-xs shadow-lg"><p className="font-bold">{e.title}</p><p className="mt-1 text-muted-foreground">{time}{e.description ? ` · ${e.description}` : ""}</p></TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    );
                  })}
                  {dayEvents.length > 4 && <button className="px-1 text-left text-[10px] font-semibold text-muted-foreground hover:text-primary">+ {dayEvents.length - 4} outros</button>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-1">
        {Object.entries(KIND_LABEL).map(([k, l]) => <Badge key={k} variant="outline" className={cn("rounded-full px-2.5 py-1 text-[9px] font-medium", KIND_COLOR[k as keyof typeof KIND_COLOR])}>{l}</Badge>)}
      </div>
    </div>
  );
}

