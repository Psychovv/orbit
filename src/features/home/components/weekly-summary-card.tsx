"use client";

import Link from "next/link";
import { CalendarRange, CheckSquare, Flame, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { formatBRL } from "@/features/finance/domain/money";
import { formatFocusDuration } from "@/features/tasks/domain/focus";
import { cn } from "@/shared/lib/utils";
import { expenseChangePercent } from "../domain/weekly-summary";
import { useWeeklySummary } from "../hooks/use-weekly-summary";

function percent(done: number, total: number): number {
  return total === 0 ? 0 : Math.round((done / total) * 100);
}

function Meter({ value, className }: { value: number; className: string }) {
  return (
    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-200/70 dark:bg-zinc-800" aria-hidden>
      <div className={cn("h-full rounded-full transition-[width] duration-500", className)} style={{ width: `${value}%` }} />
    </div>
  );
}

/** Três números da semana: tarefas, hábitos e gastos (com a variação contra a semana anterior). */
export function WeeklySummaryCard() {
  const summary = useWeeklySummary();
  if (!summary) return null;

  const { tasks, habits, finance } = summary;
  const change = expenseChangePercent(finance);
  const tile =
    "group block rounded-2xl border border-zinc-200/80 bg-white/70 p-4 transition-colors hover:border-brand/40 dark:border-zinc-800/80 dark:bg-[#121020]/70";
  const label = "flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400";
  const value = "mt-2 text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50";
  const hint = "mt-0.5 text-xs text-zinc-500 dark:text-zinc-400";

  return (
    <section className="relative mb-8" aria-labelledby="weekly-summary-title">
      <h2
        id="weekly-summary-title"
        className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-zinc-500 dark:text-zinc-400"
      >
        <CalendarRange className="h-3.5 w-3.5 text-brand" />
        Sua semana
      </h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <Link href="/tasks" data-clawd-perch="" className={tile}>
          <p className={label}>
            <CheckSquare className="h-3.5 w-3.5 text-brand" />
            Tarefas
          </p>
          <p className={value}>
            {tasks.completed}
            <span className="text-base font-semibold text-zinc-400"> / {tasks.total}</span>
          </p>
          <p className={hint}>
            {tasks.total === 0
              ? "Nada agendado na semana"
              : tasks.focusSeconds > 0
                ? `concluídas · ${formatFocusDuration(tasks.focusSeconds)} de foco`
                : "concluídas"}
          </p>
          <Meter value={percent(tasks.completed, tasks.total)} className="bg-brand" />
        </Link>

        <Link href="/habits" data-clawd-perch="" className={tile}>
          <p className={label}>
            <Flame className="h-3.5 w-3.5 text-amber-500" />
            Hábitos
          </p>
          <p className={value}>{habits.scheduled === 0 ? "—" : `${percent(habits.completed, habits.scheduled)}%`}</p>
          <p className={hint}>
            {habits.scheduled === 0
              ? "Nenhum hábito agendado"
              : `${habits.completed} de ${habits.scheduled} check-ins até hoje`}
          </p>
          <Meter value={percent(habits.completed, habits.scheduled)} className="bg-amber-500" />
        </Link>

        <Link href="/finance" data-clawd-perch="" className={tile}>
          <p className={label}>
            <Wallet className="h-3.5 w-3.5 text-emerald-500" />
            Gastos
          </p>
          <p className={value}>{formatBRL(finance.expenseCents)}</p>
          <p className={cn(hint, "flex items-center gap-1")}>
            {change === null ? (
              finance.incomeCents > 0 ? (
                `entrou ${formatBRL(finance.incomeCents)}`
              ) : (
                "na semana até agora"
              )
            ) : (
              <>
                {change > 0 ? (
                  <TrendingUp className="h-3.5 w-3.5 text-rose-500" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5 text-emerald-500" />
                )}
                <span className={change > 0 ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400"}>
                  {change > 0 ? "+" : ""}
                  {change}%
                </span>
                vs. mesmos dias da semana passada
              </>
            )}
          </p>
        </Link>
      </div>
    </section>
  );
}
