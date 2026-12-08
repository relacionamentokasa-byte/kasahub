import { describe, expect, it } from "vitest";
import { calculateJobDeadline } from "./job-deadline";

const now = new Date(2026, 11, 7, 12, 0, 0);

describe("calculateJobDeadline", () => {
  it("marks a distant deadline as healthy", () => {
    expect(
      calculateJobDeadline({
        dueDate: "2026-12-20",
        createdAt: "2026-12-01T09:00:00",
        now,
      }),
    ).toMatchObject({ state: "healthy", label: "13d restantes", isOverdue: false });
  });

  it("turns yellow as the deadline approaches or the window is mostly consumed", () => {
    expect(
      calculateJobDeadline({
        dueDate: "2026-12-10",
        createdAt: "2026-12-01T09:00:00",
        now,
      }),
    ).toMatchObject({ state: "warning", label: "3d restantes" });
  });

  it("keeps a deadline due today visible as today until the end of the day", () => {
    expect(
      calculateJobDeadline({ dueDate: "2026-12-07", createdAt: "2026-12-01T09:00:00", now }),
    ).toMatchObject({ state: "warning", label: "Hoje", daysLeft: 0, isOverdue: false });
  });

  it("marks overdue jobs red", () => {
    expect(
      calculateJobDeadline({
        dueDate: "2026-12-05",
        createdAt: "2026-12-01T09:00:00",
        now,
      }),
    ).toMatchObject({ state: "overdue", label: "Atrasado 2d", isOverdue: true });
  });

  it("keeps completed jobs neutral even when their deadline passed", () => {
    expect(calculateJobDeadline({ dueDate: "2026-12-05", now, isDone: true })).toMatchObject({
      state: "done",
      label: "Concluído",
      isOverdue: false,
    });
  });

  it("handles jobs without a deadline", () => {
    expect(calculateJobDeadline({ now })).toMatchObject({ state: "none", label: "Sem prazo" });
  });
});
