"use client";

import { AlertTriangle, CalendarArrowDown } from "lucide-react";
import { formatShortDate } from "@/shared/lib/date-utils";
import { Button } from "@/shared/ui/button";
import { useOverdueTasks } from "../hooks/use-overdue-tasks";
import { useBringTasksToToday } from "../hooks/use-tasks";

/** Aviso de tarefas atrasadas com atalho para trazê-las todas para hoje. Some quando não há nenhuma. */
export function OverdueBanner() {
  const overdue = useOverdueTasks();
  const { bring, isPending } = useBringTasksToToday();
  if (!overdue || overdue.length === 0) return null;

  const oldest = overdue[0];
  const preview = overdue
    .slice(0, 3)
    .map((task) => task.title)
    .join(", ");
  const rest = overdue.length - 3;

  return (
    <div
      role="status"
      data-clawd-perch=""
      className="flex flex-col gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center dark:border-rose-400/20 dark:text-rose-300"
    >
      <AlertTriangle className="hidden h-4 w-4 shrink-0 opacity-80 sm:block" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          {overdue.length === 1 ? "1 tarefa atrasada" : `${overdue.length} tarefas atrasadas`}
          <span className="font-normal opacity-80"> · desde {formatShortDate(oldest.date)}</span>
        </p>
        <p className="truncate text-xs opacity-80">
          {preview}
          {rest > 0 && ` e mais ${rest}`}
        </p>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => bring(overdue)}
        disabled={isPending}
        className="shrink-0 border-rose-500/30 text-rose-700 hover:border-rose-500/50 hover:text-rose-800 dark:text-rose-200 dark:hover:text-rose-100"
      >
        <CalendarArrowDown className="h-3.5 w-3.5" />
        Trazer para hoje
      </Button>
    </div>
  );
}
