"use client";

import { useMemo } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { financeCategoriesQuery, transactionsQuery } from "@/features/finance/hooks/use-finance";
import { savingsGoalsQuery } from "@/features/finance/hooks/use-savings-goals";
import { habitStartDate } from "@/features/habits/domain/habit.streak";
import { habitCheckinsQuery, habitsQuery } from "@/features/habits/hooks/use-habits";
import { tasksQuery } from "@/features/tasks/hooks/use-tasks";
import { todayKey } from "@/shared/lib/date-utils";
import { buildJourney, type Journey } from "../domain/journey";

/**
 * Junta o histórico inteiro dos módulos e calcula a Jornada. As listas são as mesmas do cache do
 * React Query (tarefas, lançamentos, hábitos), então as atualizações otimistas já mexem no XP.
 * `null` enquanto algo carrega.
 */
export function useJourneyData(): Journey | null {
  const today = todayKey();
  const tasks = useQuery({ ...tasksQuery(), placeholderData: keepPreviousData });
  const habits = useQuery({ ...habitsQuery(true), placeholderData: keepPreviousData });
  const transactions = useQuery({ ...transactionsQuery(), placeholderData: keepPreviousData });
  const categories = useQuery(financeCategoriesQuery());
  const goals = useQuery(savingsGoalsQuery());

  // Check-ins desde o primeiro dia do hábito mais antigo (inclusive arquivados).
  const checkinsRange = useMemo(() => {
    if (!habits.data) return null;
    let from = today;
    for (const habit of habits.data) {
      const start = habitStartDate(habit);
      if (start < from) from = start;
    }
    return { from, to: today };
  }, [habits.data, today]);

  const checkins = useQuery({
    ...habitCheckinsQuery(checkinsRange ?? { from: today, to: today }),
    enabled: checkinsRange !== null,
    placeholderData: keepPreviousData,
  });

  return useMemo(() => {
    if (!tasks.data || !habits.data || !checkins.data || !transactions.data || !categories.data || !goals.data) return null;
    return buildJourney(
      {
        tasks: tasks.data,
        habits: habits.data,
        checkins: checkins.data,
        transactions: transactions.data,
        financeCategories: categories.data,
        goals: goals.data,
      },
      today
    );
  }, [tasks.data, habits.data, checkins.data, transactions.data, categories.data, goals.data, today]);
}
