"use client";

import { useMemo } from "react";
import { computeBudgetUsage } from "@/features/finance/domain/metrics";
import { useFinanceCategories, useTransactions } from "@/features/finance/hooks/use-finance";
import { useHabitsSummary } from "@/features/habits/hooks/use-habits-summary";
import { useOverdueTasks } from "@/features/tasks/hooks/use-overdue-tasks";
import { useTodayTasksSummary } from "@/features/tasks/hooks/use-today-tasks";
import { getYearMonthKey, monthRange } from "@/shared/lib/date-utils";
import { buildHomeAlerts, type HomeAlert } from "../domain/home-alerts";

/** Alertas do hub (tarefas, orçamento e hábitos). Lista vazia enquanto carrega. */
export function useHomeAlerts(): HomeAlert[] {
  const monthKey = getYearMonthKey(new Date());
  const range = useMemo(() => monthRange(monthKey), [monthKey]);

  const transactionsQuery = useTransactions(range);
  const categoriesQuery = useFinanceCategories();
  const habits = useHabitsSummary();
  const todayTasks = useTodayTasksSummary();
  const overdue = useOverdueTasks();

  const tasks = useMemo(() => {
    if (!todayTasks || !overdue) return null;
    return { pendingToday: todayTasks.total - todayTasks.completed, overdue: overdue.length };
  }, [todayTasks, overdue]);

  return useMemo(() => {
    if (!transactionsQuery.data || !categoriesQuery.data) {
      return buildHomeAlerts({ habits, tasks });
    }

    const { items } = computeBudgetUsage(categoriesQuery.data, transactionsQuery.data);
    return buildHomeAlerts({ budgetItems: items, habits, tasks });
  }, [transactionsQuery.data, categoriesQuery.data, habits, tasks]);
}
