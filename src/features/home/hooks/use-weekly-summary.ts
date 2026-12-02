"use client";

import { useMemo } from "react";
import { useTransactions } from "@/features/finance/hooks/use-finance";
import { useHabitCheckins, useHabits } from "@/features/habits/hooks/use-habits";
import { useTasks } from "@/features/tasks/hooks/use-tasks";
import { todayKey, weekRange } from "@/shared/lib/date-utils";
import { buildWeeklySummary, previousWeekSpan, type WeeklySummary } from "../domain/weekly-summary";

/** Resumo da semana corrente (segunda a domingo). `null` enquanto carrega. */
export function useWeeklySummary(): WeeklySummary | null {
  const today = todayKey();
  const week = useMemo(() => weekRange(new Date(`${today}T12:00:00`)), [today]);
  // Gastos desde a segunda anterior, para comparar com os mesmos dias da semana passada.
  const financeRange = useMemo(() => ({ from: previousWeekSpan(week.from, week.to).from, to: week.to }), [week]);

  const tasksQuery = useTasks(week);
  const transactionsQuery = useTransactions(financeRange);
  const habitsQuery = useHabits();
  const checkinsQuery = useHabitCheckins(week);

  return useMemo(() => {
    if (!tasksQuery.data || !transactionsQuery.data || !habitsQuery.data || !checkinsQuery.data) return null;
    return buildWeeklySummary({
      weekFrom: week.from,
      weekTo: week.to,
      today,
      tasks: tasksQuery.data,
      transactions: transactionsQuery.data,
      habits: habitsQuery.data,
      checkins: checkinsQuery.data,
    });
  }, [week, today, tasksQuery.data, transactionsQuery.data, habitsQuery.data, checkinsQuery.data]);
}
