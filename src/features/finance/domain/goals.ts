import { z } from "zod";
import { ColorSchema, DateKeySchema, IconSchema, IdSchema } from "@/shared/lib/schemas";
import { parseDateKey } from "@/shared/lib/date-utils";

/** Meta de economia ("caixinha"): quanto juntar, até quando e quanto já foi guardado. */
export const SavingsGoalSchema = z.object({
  id: IdSchema,
  name: z.string().trim().min(1).max(60),
  icon: IconSchema,
  color: ColorSchema,
  targetCents: z.number().int().positive().max(100_000_000_00),
  savedCents: z.number().int().nonnegative().max(100_000_000_00),
  /** Prazo opcional (YYYY-MM-DD). */
  deadline: DateKeySchema.optional(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type SavingsGoal = z.infer<typeof SavingsGoalSchema>;

export const CreateSavingsGoalSchema = SavingsGoalSchema.pick({
  name: true,
  icon: true,
  color: true,
  targetCents: true,
  deadline: true,
}).extend({ savedCents: SavingsGoalSchema.shape.savedCents.default(0) });
export type CreateSavingsGoalInput = z.input<typeof CreateSavingsGoalSchema>;

export const UpdateSavingsGoalSchema = CreateSavingsGoalSchema.partial().extend({
  savedCents: SavingsGoalSchema.shape.savedCents.optional(),
  /** `null` tira o prazo. */
  deadline: DateKeySchema.nullable().optional(),
});
export type UpdateSavingsGoalInput = z.infer<typeof UpdateSavingsGoalSchema>;

export type GoalStatus = "done" | "on_track" | "behind" | "overdue" | "no_deadline";

export interface GoalProgress {
  percent: number;
  remainingCents: number;
  /** Meses inteiros até o prazo, contando o atual. Nulo sem prazo. */
  monthsLeft: number | null;
  /** Quanto guardar por mês para chegar no prazo. Nulo sem prazo ou já concluída. */
  monthlyNeededCents: number | null;
  status: GoalStatus;
}

/** Meses do calendário entre `from` e `to`, incluindo os dois. Negativo se o prazo já passou. */
export function monthsBetween(from: string, to: string): number {
  const a = parseDateKey(from);
  const b = parseDateKey(to);
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) + 1;
}

/**
 * Progresso e ritmo de uma meta em `today`.
 * "No ritmo" compara o guardado com a fração do tempo já passada desde a criação até o prazo.
 */
export function goalProgress(goal: SavingsGoal, today: string): GoalProgress {
  const remainingCents = Math.max(0, goal.targetCents - goal.savedCents);
  const percent = Math.min(100, Math.floor((goal.savedCents / goal.targetCents) * 100));

  if (remainingCents === 0) {
    return { percent: 100, remainingCents, monthsLeft: null, monthlyNeededCents: null, status: "done" };
  }
  if (!goal.deadline) {
    return { percent, remainingCents, monthsLeft: null, monthlyNeededCents: null, status: "no_deadline" };
  }
  if (goal.deadline < today) {
    return { percent, remainingCents, monthsLeft: 0, monthlyNeededCents: remainingCents, status: "overdue" };
  }

  const monthsLeft = Math.max(1, monthsBetween(today, goal.deadline));
  const monthlyNeededCents = Math.ceil(remainingCents / monthsLeft);

  const start = goal.createdAt.slice(0, 10);
  const total = parseDateKey(goal.deadline).getTime() - parseDateKey(start).getTime();
  const elapsed = parseDateKey(today).getTime() - parseDateKey(start).getTime();
  const expectedFraction = total > 0 ? Math.min(1, Math.max(0, elapsed / total)) : 1;
  const status: GoalStatus = goal.savedCents >= goal.targetCents * expectedFraction ? "on_track" : "behind";

  return { percent, remainingCents, monthsLeft, monthlyNeededCents, status };
}

/** Guardar (positivo) ou retirar (negativo); nunca abaixo de zero. */
export function applyGoalDeposit(goal: SavingsGoal, deltaCents: number): number {
  return Math.max(0, goal.savedCents + Math.round(deltaCents));
}

export const GOAL_STATUS_LABELS: Record<GoalStatus, string> = {
  done: "Concluída",
  on_track: "No ritmo",
  behind: "Atrasada",
  overdue: "Prazo vencido",
  no_deadline: "Sem prazo",
};
