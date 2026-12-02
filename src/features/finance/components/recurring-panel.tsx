"use client";

import { CalendarCheck, CheckCircle2, Repeat, Settings2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import { formatShortDate } from "@/shared/lib/date-utils";
import type { FinanceCategory } from "../domain/finance.schema";
import { formatBRL } from "../domain/money";
import { sumPendingRecurring } from "../domain/recurring";
import {
  useLaunchRecurring,
  usePendingRecurring,
  useRecurringTransactions,
} from "../hooks/use-recurring-transactions";

interface RecurringPanelProps {
  monthKey: string;
  monthLabel: string;
  /** Saldo do mês até agora (receitas − despesas), para projetar o fechamento. */
  savedCents: number;
  categories: FinanceCategory[];
  onManage: () => void;
}

/** Lançamentos fixos do mês ainda não lançados, com lançar um a um ou todos, e o saldo projetado. */
export function RecurringPanel({ monthKey, monthLabel, savedCents, categories, onManage }: RecurringPanelProps) {
  const recurringQuery = useRecurringTransactions();
  const pending = usePendingRecurring(monthKey);
  const { launch, isPending } = useLaunchRecurring();

  if (!recurringQuery.data || !pending) return null;

  const shell = "rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white/70 dark:bg-[#121020]/70";

  if (recurringQuery.data.length === 0) {
    return (
      <div className={cn(shell, "flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center")}>
        <Repeat className="hidden h-5 w-5 shrink-0 text-brand sm:block" />
        <p className="flex-1 text-sm text-zinc-600 dark:text-zinc-300">
          Cadastre aluguel, salário e assinaturas como <strong>lançamentos fixos</strong> e lance todo mês com um clique.
        </p>
        <Button variant="secondary" size="sm" onClick={onManage} className="shrink-0">
          <Repeat className="h-3.5 w-3.5" />
          Cadastrar fixos
        </Button>
      </div>
    );
  }

  if (pending.length === 0) {
    return (
      <div className={cn(shell, "flex items-center gap-3 px-5 py-3 text-sm text-zinc-600 dark:text-zinc-300")}>
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
        <span className="flex-1">Todos os lançamentos fixos de {monthLabel} já foram lançados.</span>
        <Button variant="ghost" size="sm" onClick={onManage}>
          <Settings2 className="h-3.5 w-3.5" />
          Gerenciar
        </Button>
      </div>
    );
  }

  const categoriesById = new Map(categories.map((c) => [c.id, c]));
  const totals = sumPendingRecurring(pending);
  const projectedCents = savedCents + totals.incomeCents - totals.expenseCents;

  return (
    <section className={cn(shell, "p-5")} aria-labelledby="recurring-panel-title">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="recurring-panel-title" className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
            <Repeat className="h-4 w-4 text-brand" />
            Fixos a lançar em {monthLabel}
          </h3>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {totals.incomeCents > 0 && <span className="text-emerald-600 dark:text-emerald-400">+{formatBRL(totals.incomeCents)}</span>}
            {totals.incomeCents > 0 && totals.expenseCents > 0 && " · "}
            {totals.expenseCents > 0 && <span className="text-rose-600 dark:text-rose-400">−{formatBRL(totals.expenseCents)}</span>}
            {" · "}saldo projetado do mês{" "}
            <strong className={projectedCents >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
              {formatBRL(projectedCents)}
            </strong>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onManage}>
            <Settings2 className="h-3.5 w-3.5" />
            Gerenciar
          </Button>
          <Button variant="primary" size="sm" onClick={() => launch(pending)} disabled={isPending}>
            <CalendarCheck className="h-3.5 w-3.5" />
            {pending.length === 1 ? "Lançar" : `Lançar todos (${pending.length})`}
          </Button>
        </div>
      </div>

      <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
        {pending.map((item) => {
          const { recurring } = item;
          const category = recurring.categoryId ? categoriesById.get(recurring.categoryId) : undefined;
          return (
            <li key={recurring.id} className="flex items-center gap-3 py-2.5">
              <span className="text-lg" aria-hidden>
                {category?.icon ?? "🔁"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{recurring.description}</p>
                <p className="text-xs text-zinc-500">{formatShortDate(item.date)}</p>
              </div>
              <span
                className={cn(
                  "font-mono text-sm font-bold",
                  recurring.type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                )}
              >
                {recurring.type === "income" ? "+" : "−"}
                {formatBRL(recurring.amountCents)}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => launch([item])}
                disabled={isPending}
                aria-label={`Lançar ${recurring.description}`}
              >
                Lançar
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
