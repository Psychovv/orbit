"use client";

import { useState } from "react";
import { Minus, MoreHorizontal, Pencil, PiggyBank, Plus, Target, Trash2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import { formatShortDate, todayKey } from "@/shared/lib/date-utils";
import { GOAL_STATUS_LABELS, goalProgress, type CreateSavingsGoalInput, type SavingsGoal } from "../domain/goals";
import { formatBRL, parseAmountInput } from "../domain/money";
import {
  useCreateSavingsGoal,
  useDeleteSavingsGoal,
  useGoalDeposit,
  useSavingsGoals,
  useUpdateSavingsGoal,
} from "../hooks/use-savings-goals";
import { SavingsGoalModal } from "./savings-goal-modal";

const STATUS_STYLES = {
  done: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  on_track: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  behind: "bg-amber-500/15 text-amber-800 dark:text-amber-200",
  overdue: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  no_deadline: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-300",
} as const;

/** "Metas": caixinhas com progresso, quanto guardar por mês e guardar/retirar rápido. */
export function SavingsGoalsPanel() {
  const { data: goals } = useSavingsGoals();
  const create = useCreateSavingsGoal();
  const update = useUpdateSavingsGoal();
  const remove = useDeleteSavingsGoal();
  const deposit = useGoalDeposit();
  const [editing, setEditing] = useState<SavingsGoal | null | undefined>(undefined);

  if (!goals) return null;

  const save = (input: CreateSavingsGoalInput) => {
    if (editing) update.mutate({ id: editing.id, patch: { ...input, deadline: input.deadline ?? null } });
    else create.mutate(input);
  };

  const totalSaved = goals.reduce((sum, g) => sum + g.savedCents, 0);

  return (
    <section
      aria-labelledby="goals-title"
      className="rounded-2xl border border-zinc-200/80 bg-white/70 p-5 dark:border-zinc-800/80 dark:bg-[#121020]/70"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="goals-title" className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
            <Target className="h-4 w-4 text-brand" />
            Metas
          </h3>
          {goals.length > 0 && (
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {formatBRL(totalSaved)} guardados em {goals.length} {goals.length === 1 ? "meta" : "metas"}
            </p>
          )}
        </div>
        <Button variant="secondary" size="sm" onClick={() => setEditing(null)}>
          <Plus className="h-3.5 w-3.5" />
          Nova meta
        </Button>
      </div>

      {goals.length === 0 ? (
        <p className="flex items-center gap-3 text-sm text-zinc-600 dark:text-zinc-300">
          <PiggyBank className="h-5 w-5 shrink-0 text-brand" />
          Crie uma meta (viagem, reserva, um notebook) e veja quanto guardar por mês para chegar lá.
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              onDeposit={(delta) => deposit(goal, delta)}
              onEdit={() => setEditing(goal)}
              onDelete={() => remove(goal)}
            />
          ))}
        </div>
      )}

      <SavingsGoalModal isOpen={editing !== undefined} onClose={() => setEditing(undefined)} goal={editing} onSubmit={save} />
    </section>
  );
}

function GoalCard({
  goal,
  onDeposit,
  onEdit,
  onDelete,
}: {
  goal: SavingsGoal;
  onDeposit: (deltaCents: number) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [amount, setAmount] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const progress = goalProgress(goal, todayKey());
  const cents = parseAmountInput(amount);

  const move = (sign: 1 | -1) => {
    if (cents === null) return;
    onDeposit(sign * cents);
    setAmount("");
  };

  return (
    <article aria-label={goal.name} className="rounded-xl border border-zinc-200/80 p-4 dark:border-zinc-800/80">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            <span className="mr-1.5">{goal.icon}</span>
            {goal.name}
          </p>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">{formatBRL(goal.savedCents)}</span>
            {" de "}
            {formatBRL(goal.targetCents)}
            {goal.deadline && ` · até ${formatShortDate(goal.deadline)}`}
          </p>
        </div>
        <div className="relative flex shrink-0 items-center gap-1">
          <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", STATUS_STYLES[progress.status])}>
            {GOAL_STATUS_LABELS[progress.status]}
          </span>
          <button
            type="button"
            aria-label={`Opções da meta ${goal.name}`}
            onClick={() => setMenuOpen((o) => !o)}
            className="cursor-pointer rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {menuOpen && (
            <>
              <button type="button" aria-label="Fechar menu" className="fixed inset-0 z-10 cursor-default" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 top-full z-20 mt-1 w-32 overflow-hidden rounded-xl border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-800 dark:bg-[#151225]">
                <button type="button" onClick={() => { setMenuOpen(false); onEdit(); }} className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:text-zinc-200 dark:hover:bg-zinc-800/60">
                  <Pencil className="h-3.5 w-3.5" /> Editar
                </button>
                <button type="button" onClick={() => { setMenuOpen(false); onDelete(); }} className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30">
                  <Trash2 className="h-3.5 w-3.5" /> Excluir
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div
        role="progressbar"
        aria-label={`Progresso de ${goal.name}`}
        aria-valuenow={progress.percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
      >
        <div className="h-full rounded-full transition-all" style={{ width: `${progress.percent}%`, backgroundColor: goal.color }} />
      </div>
      <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
        {progress.status === "done"
          ? "Meta alcançada 🎉"
          : progress.monthlyNeededCents !== null
            ? progress.status === "overdue"
              ? `Faltam ${formatBRL(progress.remainingCents)}`
              : `${progress.percent}% · guarde ${formatBRL(progress.monthlyNeededCents)}/mês por ${progress.monthsLeft} ${progress.monthsLeft === 1 ? "mês" : "meses"}`
            : `${progress.percent}% · faltam ${formatBRL(progress.remainingCents)}`}
      </p>

      <form
        className="mt-3 flex items-center gap-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          move(1);
        }}
      >
        <input
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          inputMode="decimal"
          placeholder="R$ 0,00"
          aria-label={`Valor para ${goal.name}`}
          className="h-8 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-white/70 px-2.5 font-mono text-xs text-zinc-900 placeholder:text-zinc-400 focus-visible:border-brand focus-visible:outline-none dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-100"
        />
        <button
          type="submit"
          disabled={cents === null}
          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" /> Guardar
        </button>
        <button
          type="button"
          disabled={cents === null || goal.savedCents === 0}
          onClick={() => move(-1)}
          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 px-2.5 text-xs font-medium text-zinc-600 hover:border-rose-400 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-800 dark:text-zinc-300"
        >
          <Minus className="h-3.5 w-3.5" /> Retirar
        </button>
      </form>
    </article>
  );
}
