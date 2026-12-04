import { isInRange } from "@/shared/lib/date-utils";
import { createId, nowIso } from "@/shared/lib/id";
import { loadVersionedList, withStoreLock, writeJson } from "@/shared/lib/local-store";
import {
  CreateFinanceCategorySchema,
  CreateRecurringTransactionSchema,
  CreateTransactionSchema,
  FinanceCategorySchema,
  RecurringTransactionSchema,
  TransactionSchema,
  UpdateFinanceCategorySchema,
  UpdateRecurringTransactionSchema,
  UpdateTransactionSchema,
  type FinanceCategory,
  type RecurringTransaction,
  type Transaction,
} from "../domain/finance.schema";
import { toCents } from "../domain/money";
import {
  CreateSavingsGoalSchema,
  SavingsGoalSchema,
  UpdateSavingsGoalSchema,
  type SavingsGoal,
} from "../domain/goals";
import type {
  FinanceCategoriesRepository,
  RecurringTransactionsRepository,
  SavingsGoalsRepository,
  TransactionsRepository,
} from "./finance.repository";

export const FINANCE_STORAGE_KEYS = {
  transactions: "orbit_transactions_v2",
  categories: "orbit_finance_categories_v2",
  legacyTransactions: "orbit_transactions_v1",
  legacyCategories: "orbit_finance_categories_v1",
  recurring: "orbit_recurring_transactions_v1",
  /** Lançamentos fixos não existiam no formato antigo; a chave só satisfaz `loadVersionedList`. */
  legacyRecurring: "orbit_recurring_transactions_v0",
  goals: "orbit_savings_goals_v1",
  /** Metas não existiam no formato antigo; a chave só satisfaz `loadVersionedList`. */
  legacyGoals: "orbit_savings_goals_v0",
} as const;

/** Converte uma transação do formato v1 (`amount` em reais, sem timestamps). */
export function migrateLegacyTransaction(raw: unknown): Transaction | null {
  if (!raw || typeof raw !== "object") return null;
  const t = raw as Record<string, unknown>;
  const date = typeof t.date === "string" ? t.date : "";
  const timestamp = `${date}T12:00:00.000Z`;

  const parsed = TransactionSchema.safeParse({
    id: String(t.id ?? createId()),
    description: t.description,
    amountCents: typeof t.amount === "number" ? toCents(t.amount) : undefined,
    type: t.type,
    categoryId: typeof t.categoryId === "string" && t.categoryId ? t.categoryId : null,
    date,
    paymentMethod: t.paymentMethod ?? "pix",
    notes: typeof t.notes === "string" && t.notes.trim() ? t.notes : undefined,
    createdAt: timestamp,
    updatedAt: timestamp,
  });
  return parsed.success ? parsed.data : null;
}

export function migrateLegacyFinanceCategory(raw: unknown): FinanceCategory | null {
  if (!raw || typeof raw !== "object") return null;
  const c = raw as Record<string, unknown>;
  const parsed = FinanceCategorySchema.safeParse({
    id: c.id,
    name: c.name,
    type: c.type,
    color: c.color,
    icon: c.icon,
    monthlyBudgetCents:
      typeof c.monthlyBudget === "number" && c.monthlyBudget > 0 ? toCents(c.monthlyBudget) : undefined,
  });
  return parsed.success ? parsed.data : null;
}

const loadTransactions = () =>
  loadVersionedList({
    key: FINANCE_STORAGE_KEYS.transactions,
    legacyKey: FINANCE_STORAGE_KEYS.legacyTransactions,
    schema: TransactionSchema,
    migrate: migrateLegacyTransaction,
    seed: async () => (await import("./demo-data")).DEMO_TRANSACTIONS,
  });

const loadCategories = () =>
  loadVersionedList({
    key: FINANCE_STORAGE_KEYS.categories,
    legacyKey: FINANCE_STORAGE_KEYS.legacyCategories,
    schema: FinanceCategorySchema,
    migrate: migrateLegacyFinanceCategory,
    seed: async () => (await import("./demo-data")).DEMO_FINANCE_CATEGORIES,
  });

const loadRecurring = () =>
  loadVersionedList({
    key: FINANCE_STORAGE_KEYS.recurring,
    legacyKey: FINANCE_STORAGE_KEYS.legacyRecurring,
    schema: RecurringTransactionSchema,
    migrate: () => null,
    seed: async () => (await import("./demo-data")).DEMO_RECURRING_TRANSACTIONS,
  });

export function createLocalTransactionsRepository(): TransactionsRepository {
  return {
    list: (range) =>
      withStoreLock(async () => {
        const txs = await loadTransactions();
        return range ? txs.filter((tx) => isInRange(tx.date, range)) : txs;
      }),

    create: (input) =>
      withStoreLock(async () => {
        const now = nowIso();
        const tx: Transaction = {
          ...CreateTransactionSchema.parse(input),
          id: createId(),
          createdAt: now,
          updatedAt: now,
        };
        writeJson(FINANCE_STORAGE_KEYS.transactions, [tx, ...(await loadTransactions())]);
        return tx;
      }),

    update: (id, patch) =>
      withStoreLock(async () => {
        const data = UpdateTransactionSchema.parse(patch);
        const txs = await loadTransactions();
        const current = txs.find((tx) => tx.id === id);
        if (!current) throw new Error(`Transaction ${id} not found`);
        const next: Record<string, unknown> = { ...current, ...data, updatedAt: nowIso() };
        if (next.notes == null || next.notes === "") delete next.notes;
        const updated = TransactionSchema.parse(next);
        writeJson(
          FINANCE_STORAGE_KEYS.transactions,
          txs.map((tx) => (tx.id === id ? updated : tx))
        );
        return updated;
      }),

    remove: (id) =>
      withStoreLock(async () => {
        const txs = await loadTransactions();
        writeJson(
          FINANCE_STORAGE_KEYS.transactions,
          txs.filter((tx) => tx.id !== id)
        );
      }),

    restore: (transaction) =>
      withStoreLock(async () => {
        const restored = TransactionSchema.parse(transaction);
        const txs = await loadTransactions();
        writeJson(FINANCE_STORAGE_KEYS.transactions, [restored, ...txs.filter((tx) => tx.id !== restored.id)]);
        return restored;
      }),
  };
}

export function createLocalFinanceCategoriesRepository(): FinanceCategoriesRepository {
  return {
    list: () => withStoreLock(loadCategories),

    create: (input) =>
      withStoreLock(async () => {
        const category: FinanceCategory = { ...CreateFinanceCategorySchema.parse(input), id: createId() };
        writeJson(FINANCE_STORAGE_KEYS.categories, [...(await loadCategories()), category]);
        return category;
      }),

    update: (id, patch) =>
      withStoreLock(async () => {
        const data = UpdateFinanceCategorySchema.parse(patch);
        const categories = await loadCategories();
        const current = categories.find((c) => c.id === id);
        if (!current) throw new Error(`Finance category ${id} not found`);
        const next: Record<string, unknown> = { ...current, ...data };
        if (next.monthlyBudgetCents == null) delete next.monthlyBudgetCents;
        const updated = FinanceCategorySchema.parse(next);
        writeJson(
          FINANCE_STORAGE_KEYS.categories,
          categories.map((c) => (c.id === id ? updated : c))
        );
        return updated;
      }),

    remove: (id) =>
      withStoreLock(async () => {
        const categories = await loadCategories();
        writeJson(
          FINANCE_STORAGE_KEYS.categories,
          categories.filter((c) => c.id !== id)
        );
        const txs = await loadTransactions();
        writeJson(
          FINANCE_STORAGE_KEYS.transactions,
          txs.map((tx) => (tx.categoryId === id ? { ...tx, categoryId: null, updatedAt: nowIso() } : tx))
        );
      }),
  };
}

export function createLocalRecurringTransactionsRepository(): RecurringTransactionsRepository {
  return {
    list: () => withStoreLock(loadRecurring),

    create: (input) =>
      withStoreLock(async () => {
        const now = nowIso();
        const recurring: RecurringTransaction = {
          ...CreateRecurringTransactionSchema.parse(input),
          id: createId(),
          createdAt: now,
          updatedAt: now,
        };
        writeJson(FINANCE_STORAGE_KEYS.recurring, [...(await loadRecurring()), recurring]);
        return recurring;
      }),

    update: (id, patch) =>
      withStoreLock(async () => {
        const data = UpdateRecurringTransactionSchema.parse(patch);
        const recurrings = await loadRecurring();
        const current = recurrings.find((r) => r.id === id);
        if (!current) throw new Error(`Recurring transaction ${id} not found`);
        const next: Record<string, unknown> = { ...current, ...data, updatedAt: nowIso() };
        if (next.endMonth == null) delete next.endMonth;
        const updated = RecurringTransactionSchema.parse(next);
        writeJson(
          FINANCE_STORAGE_KEYS.recurring,
          recurrings.map((r) => (r.id === id ? updated : r))
        );
        return updated;
      }),

    remove: (id) =>
      withStoreLock(async () => {
        writeJson(
          FINANCE_STORAGE_KEYS.recurring,
          (await loadRecurring()).filter((r) => r.id !== id)
        );
        const txs = await loadTransactions();
        writeJson(
          FINANCE_STORAGE_KEYS.transactions,
          txs.map((tx) => {
            if (tx.recurringId !== id) return tx;
            const unlinked: Transaction = { ...tx, updatedAt: nowIso() };
            delete unlinked.recurringId;
            return unlinked;
          })
        );
      }),
  };
}

const loadGoals = () =>
  loadVersionedList({
    key: FINANCE_STORAGE_KEYS.goals,
    legacyKey: FINANCE_STORAGE_KEYS.legacyGoals,
    schema: SavingsGoalSchema,
    migrate: () => null,
    seed: async () => (await import("./demo-data")).demoSavingsGoals(),
  });

export function createLocalSavingsGoalsRepository(): SavingsGoalsRepository {
  return {
    list: () => withStoreLock(loadGoals),

    create: (input) =>
      withStoreLock(async () => {
        const now = nowIso();
        const goal: SavingsGoal = { ...CreateSavingsGoalSchema.parse(input), id: createId(), createdAt: now, updatedAt: now };
        writeJson(FINANCE_STORAGE_KEYS.goals, [...(await loadGoals()), goal]);
        return goal;
      }),

    update: (id, patch) =>
      withStoreLock(async () => {
        const { deadline, ...rest } = UpdateSavingsGoalSchema.parse(patch);
        const goals = await loadGoals();
        const current = goals.find((g) => g.id === id);
        if (!current) throw new Error(`Savings goal ${id} not found`);
        const next: Record<string, unknown> = { ...current, ...rest, updatedAt: nowIso() };
        if (deadline === null) delete next.deadline;
        else if (deadline !== undefined) next.deadline = deadline;
        const updated = SavingsGoalSchema.parse(next);
        writeJson(FINANCE_STORAGE_KEYS.goals, goals.map((g) => (g.id === id ? updated : g)));
        return updated;
      }),

    remove: (id) =>
      withStoreLock(async () => {
        writeJson(FINANCE_STORAGE_KEYS.goals, (await loadGoals()).filter((g) => g.id !== id));
      }),
  };
}
