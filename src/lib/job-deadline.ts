const DAY_MS = 86_400_000;

type DeadlineInput = {
  dueDate?: string | null;
  createdAt?: string | null;
  now?: Date | string;
  isDone?: boolean;
};

export type JobDeadlineState = "none" | "done" | "healthy" | "warning" | "overdue";

export type JobDeadline = {
  state: JobDeadlineState;
  label: string;
  daysLeft: number | null;
  usedPercent: number;
  isDone: boolean;
  isOverdue: boolean;
};

export type JobDeadlineStyles = {
  text: string;
  border: string;
  background: string;
  bar: string;
};

export function getJobDeadlineStyles(state: JobDeadlineState): JobDeadlineStyles {
  switch (state) {
    case "overdue":
      return {
        text: "text-rose-500",
        border: "border-rose-500/30",
        background: "bg-rose-500/10",
        bar: "bg-rose-500",
      };
    case "warning":
      return {
        text: "text-amber-600 dark:text-amber-400",
        border: "border-amber-500/30",
        background: "bg-amber-500/10",
        bar: "bg-amber-500",
      };
    case "healthy":
      return {
        text: "text-emerald-600 dark:text-emerald-400",
        border: "border-emerald-500/30",
        background: "bg-emerald-500/10",
        bar: "bg-emerald-500",
      };
    case "done":
      return {
        text: "text-muted-foreground",
        border: "border-border/40",
        background: "bg-muted/10",
        bar: "bg-emerald-500/40",
      };
    default:
      return {
        text: "text-muted-foreground/70",
        border: "border-border/40",
        background: "bg-muted/10",
        bar: "bg-muted-foreground/30",
      };
  }
}

function toDate(value: Date | string | undefined | null): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function dueDateAtEndOfDay(value: string): Date | null {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  if (![year, month, day].every(Number.isFinite)) return null;
  const date = new Date(year, month - 1, day, 23, 59, 59, 999);
  return Number.isNaN(date.getTime()) ? null : date;
}

function calendarDate(date: Date): string {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => (index === 0 ? String(part) : String(part).padStart(2, "0")))
    .join("-");
}

function calendarDayIndex(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;
}

function calendarDayDifference(later: Date, earlier: Date): number {
  return Math.round(calendarDayIndex(later) - calendarDayIndex(earlier));
}

export function calculateJobDeadline({
  dueDate,
  createdAt,
  now: nowInput = new Date(),
  isDone = false,
}: DeadlineInput): JobDeadline {
  if (isDone) {
    return {
      state: "done",
      label: "Concluído",
      daysLeft: null,
      usedPercent: 100,
      isDone: true,
      isOverdue: false,
    };
  }

  if (!dueDate) {
    return {
      state: "none",
      label: "Sem prazo",
      daysLeft: null,
      usedPercent: 0,
      isDone: false,
      isOverdue: false,
    };
  }

  const due = dueDateAtEndOfDay(dueDate);
  const now = toDate(nowInput);
  if (!due || !now) {
    return {
      state: "none",
      label: "Sem prazo",
      daysLeft: null,
      usedPercent: 0,
      isDone: false,
      isOverdue: false,
    };
  }

  const dueMs = due.getTime();
  const nowMs = now.getTime();
  const remainingMs = dueMs - nowMs;
  const daysUntilDue = calendarDayDifference(due, now);
  const daysLeft = Math.max(0, daysUntilDue);
  const created = toDate(createdAt) ?? new Date(nowMs - 7 * DAY_MS);
  const totalMs = Math.max(dueMs - created.getTime(), DAY_MS);
  const usedPercent = Math.min(
    100,
    Math.max(0, Math.round(((nowMs - created.getTime()) / totalMs) * 100)),
  );

  if (remainingMs < 0) {
    const overdueDays = Math.max(1, Math.abs(daysUntilDue));
    return {
      state: "overdue",
      label: `Atrasado ${overdueDays}d`,
      daysLeft: -overdueDays,
      usedPercent: 100,
      isDone: false,
      isOverdue: true,
    };
  }

  if (calendarDate(due) === calendarDate(now)) {
    return {
      state: "warning",
      label: "Hoje",
      daysLeft: 0,
      usedPercent,
      isDone: false,
      isOverdue: false,
    };
  }

  const state: JobDeadlineState = usedPercent >= 60 || daysLeft <= 3 ? "warning" : "healthy";
  return {
    state,
    label: `${daysLeft}d restantes`,
    daysLeft,
    usedPercent,
    isDone: false,
    isOverdue: false,
  };
}
