"use client";

import { useMemo } from "react";
import { addDays, formatDateKey, parseDateKey, todayKey } from "@/shared/lib/date-utils";
import { OVERDUE_LOOKBACK_DAYS, pendingOverdue } from "../domain/task.selectors";
import { useTasks } from "./use-tasks";

/** Tarefas pendentes dos últimos dias, antes de hoje. `null` enquanto carrega. */
export function useOverdueTasks() {
  const today = todayKey();
  const range = useMemo(
    () => ({
      from: formatDateKey(addDays(parseDateKey(today), -OVERDUE_LOOKBACK_DAYS)),
      to: formatDateKey(addDays(parseDateKey(today), -1)),
    }),
    [today]
  );
  const { data } = useTasks(range);
  return useMemo(() => (data ? pendingOverdue(data, today) : null), [data, today]);
}
