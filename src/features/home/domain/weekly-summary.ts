import { computeMonthlyMetrics } from "@/features/finance/domain/metrics";
import type { Transaction } from "@/features/finance/domain/finance.schema";
import { countCompletedHabitsOn } from "@/features/habits/domain/habit.streak";
import type { Habit, HabitCheckin } from "@/features/habits/domain/habit.schema";
import { isCompleted } from "@/features/tasks/domain/task.selectors";
import type { Task } from "@/features/tasks/domain/task.schema";
import { addDays, formatDateKey, parseDateKey } from "@/shared/lib/date-utils";

export interface WeeklySummary {
  tasks: { total: number; completed: number; focusSeconds: number };
  /** Só dias já passados da semana (até hoje). */
  habits: { scheduled: number; completed: number };
  finance: {
    incomeCents: number;
    expenseCents: number;
    /** Gasto nos mesmos dias da semana anterior (segunda até o dia equivalente a hoje). */
    previousExpenseCents: number;
  };
}

/** Dias de `from` até `to` (inclusive), em chaves `YYYY-MM-DD`. */
function daysBetween(from: string, to: string): string[] {
  const days: string[] = [];
  for (let d = parseDateKey(from); formatDateKey(d) <= to; d = addDays(d, 1)) days.push(formatDateKey(d));
  return days;
}

/** Mesmo intervalo, uma semana antes. */
export function previousWeekSpan(from: string, to: string): { from: string; to: string } {
  return {
    from: formatDateKey(addDays(parseDateKey(from), -7)),
    to: formatDateKey(addDays(parseDateKey(to), -7)),
  };
}

/**
 * Resumo da semana corrente para o hub.
 * `weekFrom`/`weekTo` delimitam a semana (segunda a domingo); `today` corta hábitos e a comparação de gastos.
 * `transactions` pode trazer também a semana anterior: o que estiver fora dos intervalos é ignorado.
 */
export function buildWeeklySummary(input: {
  weekFrom: string;
  weekTo: string;
  today: string;
  tasks: Task[];
  transactions: Transaction[];
  habits: Habit[];
  checkins: HabitCheckin[];
}): WeeklySummary {
  const { weekFrom, weekTo, today } = input;
  const elapsedTo = today < weekTo ? today : weekTo;

  const weekTasks = input.tasks.filter((t) => t.date >= weekFrom && t.date <= weekTo);
  const tasks = {
    total: weekTasks.length,
    completed: weekTasks.filter(isCompleted).length,
    focusSeconds: weekTasks.reduce((sum, t) => sum + t.focusSeconds, 0),
  };

  let scheduled = 0;
  let completed = 0;
  for (const day of daysBetween(weekFrom, elapsedTo)) {
    const counts = countCompletedHabitsOn(input.habits, input.checkins, day);
    scheduled += counts.total;
    completed += counts.completed;
  }

  const inSpan = (from: string, to: string) => input.transactions.filter((tx) => tx.date >= from && tx.date <= to);
  const current = computeMonthlyMetrics(inSpan(weekFrom, elapsedTo));
  const previousSpan = previousWeekSpan(weekFrom, elapsedTo);
  const previous = computeMonthlyMetrics(inSpan(previousSpan.from, previousSpan.to));

  return {
    tasks,
    habits: { scheduled, completed },
    finance: {
      incomeCents: current.incomeCents,
      expenseCents: current.expenseCents,
      previousExpenseCents: previous.expenseCents,
    },
  };
}

/** Variação percentual do gasto contra a semana anterior. `null` sem base de comparação. */
export function expenseChangePercent(finance: WeeklySummary["finance"]): number | null {
  if (finance.previousExpenseCents === 0) return null;
  return Math.round(((finance.expenseCents - finance.previousExpenseCents) / finance.previousExpenseCents) * 100);
}
