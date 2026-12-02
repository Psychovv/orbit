import { monthRange } from "@/shared/lib/date-utils";
import type { CreateTransactionInput, RecurringTransaction, Transaction } from "./finance.schema";

/** O lançamento fixo vale no mês `monthKey` (YYYY-MM)? */
export function isActiveInMonth(recurring: Pick<RecurringTransaction, "startMonth" | "endMonth">, monthKey: string): boolean {
  if (monthKey < recurring.startMonth) return false;
  return !recurring.endMonth || monthKey <= recurring.endMonth;
}

/** Data do lançamento no mês, com o dia limitado ao último dia do mês (31 em fevereiro → 28/29). */
export function occurrenceDate(recurring: Pick<RecurringTransaction, "dayOfMonth">, monthKey: string): string {
  const lastDay = Number(monthRange(monthKey).to.slice(8, 10));
  const day = Math.min(recurring.dayOfMonth, lastDay);
  return `${monthKey}-${String(day).padStart(2, "0")}`;
}

export interface PendingRecurring {
  recurring: RecurringTransaction;
  /** Data em que o lançamento cai no mês. */
  date: string;
}

/**
 * Lançamentos fixos do mês que ainda não viraram transação, ordenados pela data.
 * Uma transação com `recurringId` dentro do mês conta como lançada, mesmo em outro dia.
 */
export function pendingRecurringForMonth(
  recurrings: RecurringTransaction[],
  transactions: Pick<Transaction, "recurringId" | "date">[],
  monthKey: string
): PendingRecurring[] {
  const launched = new Set(
    transactions.filter((tx) => tx.recurringId && tx.date.startsWith(monthKey)).map((tx) => tx.recurringId)
  );
  return recurrings
    .filter((r) => isActiveInMonth(r, monthKey) && !launched.has(r.id))
    .map((recurring) => ({ recurring, date: occurrenceDate(recurring, monthKey) }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.recurring.description.localeCompare(b.recurring.description));
}

/** Soma de receitas e despesas fixas ainda não lançadas. */
export function sumPendingRecurring(pending: PendingRecurring[]): { incomeCents: number; expenseCents: number } {
  let incomeCents = 0;
  let expenseCents = 0;
  for (const { recurring } of pending) {
    if (recurring.type === "income") incomeCents += recurring.amountCents;
    else expenseCents += recurring.amountCents;
  }
  return { incomeCents, expenseCents };
}

/** Transação a criar a partir do lançamento fixo, já ligada a ele. */
export function recurringToTransactionInput({ recurring, date }: PendingRecurring): CreateTransactionInput {
  return {
    description: recurring.description,
    amountCents: recurring.amountCents,
    type: recurring.type,
    categoryId: recurring.categoryId,
    paymentMethod: recurring.paymentMethod,
    date,
    recurringId: recurring.id,
  };
}
