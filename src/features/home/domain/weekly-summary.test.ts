import { describe, expect, it } from "vitest";
import type { Transaction } from "@/features/finance/domain/finance.schema";
import type { Habit, HabitCheckin } from "@/features/habits/domain/habit.schema";
import type { Task } from "@/features/tasks/domain/task.schema";
import { buildWeeklySummary, expenseChangePercent, previousWeekSpan } from "./weekly-summary";

const stamp = "2026-11-01T12:00:00.000Z";

const task = (id: string, date: string, done: boolean, focusSeconds = 0): Task => ({
  id,
  title: id,
  date,
  categoryId: null,
  priority: "media",
  completedAt: done ? stamp : null,
  focusSeconds,
  focusStartedAt: null,
  createdAt: stamp,
  updatedAt: stamp,
});

const tx = (id: string, date: string, amountCents: number, type: "income" | "expense" = "expense", extra: Partial<Transaction> = {}): Transaction => ({
  id,
  description: id,
  amountCents,
  type,
  categoryId: null,
  date,
  paymentMethod: "pix",
  createdAt: stamp,
  updatedAt: stamp,
  ...extra,
});

const habit: Habit = {
  id: "h1",
  name: "Água",
  icon: "💧",
  color: "#3b82f6",
  period: "anytime",
  type: "boolean",
  frequencyType: "daily",
  archivedAt: null,
  createdAt: stamp,
  updatedAt: stamp,
};

const checkin = (date: string): HabitCheckin => ({ id: `c-${date}`, habitId: "h1", date, completed: true, createdAt: stamp });

// Semana de 30/11 (segunda) a 06/12; hoje é quarta, 02/12.
const week = { weekFrom: "2026-11-30", weekTo: "2026-12-06", today: "2026-12-02" };

describe("buildWeeklySummary", () => {
  it("counts the whole week's tasks and their focus time", () => {
    const summary = buildWeeklySummary({
      ...week,
      tasks: [task("a", "2026-11-30", true, 1500), task("b", "2026-12-04", false), task("old", "2026-11-29", true, 900)],
      transactions: [],
      habits: [],
      checkins: [],
    });
    expect(summary.tasks).toEqual({ total: 2, completed: 1, focusSeconds: 1500 });
  });

  it("only counts habit days up to today", () => {
    const summary = buildWeeklySummary({
      ...week,
      tasks: [],
      transactions: [],
      habits: [habit],
      checkins: [checkin("2026-11-30"), checkin("2026-12-02"), checkin("2026-12-05")],
    });
    expect(summary.habits).toEqual({ scheduled: 3, completed: 2 });
  });

  it("compares spending with the same days of last week and skips bill payments", () => {
    const summary = buildWeeklySummary({
      ...week,
      tasks: [],
      habits: [],
      checkins: [],
      transactions: [
        tx("mercado", "2026-12-01", 30000),
        tx("fatura", "2026-12-01", 99999, "expense", { countsInBalance: false }),
        tx("salario", "2026-11-30", 500000, "income"),
        tx("semana-passada", "2026-11-24", 20000),
        // Quinta da semana passada: fora do intervalo comparável (hoje é quarta).
        tx("quinta-passada", "2026-11-26", 50000),
      ],
    });
    expect(summary.finance).toEqual({ incomeCents: 500000, expenseCents: 30000, previousExpenseCents: 20000 });
    expect(expenseChangePercent(summary.finance)).toBe(50);
  });

  it("has no change percent without last week's spending", () => {
    expect(expenseChangePercent({ incomeCents: 0, expenseCents: 100, previousExpenseCents: 0 })).toBeNull();
  });

  it("shifts a span one week back", () => {
    expect(previousWeekSpan("2026-11-30", "2026-12-02")).toEqual({ from: "2026-11-23", to: "2026-11-25" });
  });
});
