import { db } from '../index';
import { transactions, financeCategories, recurringTransactions, OWNER_USER_ID } from '../schema';
import { eq, and, gte, lte } from 'drizzle-orm';
import type { TransactionsRepository, FinanceCategoriesRepository, RecurringTransactionsRepository } from '@/features/finance/data/finance.repository';
import type { Transaction, CreateTransactionInput, UpdateTransactionInput, FinanceCategory, CreateFinanceCategoryInput, UpdateFinanceCategoryInput, RecurringTransaction } from '@/features/finance/domain/finance.schema';
import { RecurringTransactionSchema } from '@/features/finance/domain/finance.schema';
import { createId, nowIso } from '@/shared/lib/id';
import { omitUserId } from './omit-user-id';
import { dismissExternalTransaction, undismissExternalTransaction } from './bank.server';

type TransactionRow = typeof transactions.$inferSelect;

/** Categoria de outro usuário (ou inexistente) vira "sem categoria". */
async function ownFinanceCategoryId(userId: string, id: string | null | undefined): Promise<string | null> {
  if (!id) return null;
  const [row] = await db
    .select({ id: financeCategories.id })
    .from(financeCategories)
    .where(and(eq(financeCategories.id, id), eq(financeCategories.userId, userId)));
  return row ? id : null;
}

function toTransaction(t: TransactionRow): Transaction {
  const { externalId, notes, institution, countsInBalance, pending, recurringId, ...rest } = omitUserId(t);
  return {
    ...rest,
    categoryId: rest.categoryId ?? null,
    ...(notes != null ? { notes } : {}),
    ...(externalId != null ? { externalId } : {}),
    ...(institution != null ? { institution } : {}),
    ...(countsInBalance === false ? { countsInBalance: false } : {}),
    ...(pending ? { pending: true } : {}),
    ...(recurringId != null ? { recurringId } : {}),
  };
}

export function createServerTransactionsRepository(userId: string): TransactionsRepository {
  const own = eq(transactions.userId, userId);
  const byId = (id: string) => and(eq(transactions.id, id), own);
  /** Só o dono importa do banco (Pluggy); os campos de importação não vêm de outros usuários. */
  const isOwner = userId === OWNER_USER_ID;
  const ownCategoryId = (id: string | null | undefined) => ownFinanceCategoryId(userId, id);
  /** Lançamento fixo de outro usuário (ou inexistente) não é vinculado. */
  const ownRecurringId = async (id: string | null | undefined): Promise<string | undefined> => {
    if (!id) return undefined;
    const [row] = await db
      .select({ id: recurringTransactions.id })
      .from(recurringTransactions)
      .where(and(eq(recurringTransactions.id, id), eq(recurringTransactions.userId, userId)));
    return row ? id : undefined;
  };

  return {
    async list(range) {
      const result = await db
        .select()
        .from(transactions)
        .where(range ? and(own, gte(transactions.date, range.from), lte(transactions.date, range.to)) : own);
      return result.map(toTransaction);
    },
    
    async create(input: CreateTransactionInput) {
      const now = nowIso();
      const tx: Transaction = {
        ...input,
        categoryId: await ownCategoryId(input.categoryId),
        notes: input.notes ?? undefined,
        recurringId: await ownRecurringId(input.recurringId),
        id: createId(),
        createdAt: now,
        updatedAt: now,
      };
      
      await db.insert(transactions).values({
        ...tx,
        userId,
        notes: tx.notes ?? null,
        recurringId: tx.recurringId ?? null,
      });
      
      return tx;
    },
    
    async update(id: string, patch: UpdateTransactionInput) {
      const now = nowIso();
      
      const currentArr = await db.select().from(transactions).where(byId(id));
      if (currentArr.length === 0) throw new Error(`Transaction ${id} not found`);
      const current = currentArr[0];

      const updated = {
        ...current,
        ...patch,
        ...(patch.categoryId !== undefined ? { categoryId: await ownCategoryId(patch.categoryId) } : {}),
        ...(patch.recurringId !== undefined ? { recurringId: (await ownRecurringId(patch.recurringId)) ?? null } : {}),
        notes: patch.notes !== undefined ? patch.notes : current.notes,
        updatedAt: now,
      };

      await db.update(transactions).set(updated).where(byId(id));
      
      return toTransaction(updated);
    },
    
    async remove(id: string) {
      const [row] = await db.delete(transactions).where(byId(id)).returning({ externalId: transactions.externalId });
      if (isOwner && row?.externalId) await dismissExternalTransaction(row.externalId);
    },
    
    async restore(input: Transaction) {
      const scoped = {
        ...input,
        categoryId: await ownCategoryId(input.categoryId),
        recurringId: await ownRecurringId(input.recurringId),
      };
      const transaction: Transaction = isOwner
        ? scoped
        : { ...scoped, externalId: undefined, institution: undefined, pending: undefined };
      const values = {
        ...transaction,
        notes: transaction.notes ?? null,
        externalId: transaction.externalId ?? null,
        institution: transaction.institution ?? null,
        countsInBalance: transaction.countsInBalance !== false,
        pending: transaction.pending === true,
        recurringId: transaction.recurringId ?? null,
      };
      // `setWhere` impede que um id de outro usuário seja sobrescrito.
      await db.insert(transactions).values({ ...values, userId }).onConflictDoUpdate({
        target: transactions.id,
        set: values,
        setWhere: own,
      });
      if (isOwner && transaction.externalId) await undismissExternalTransaction(transaction.externalId);
      return toTransaction({ ...values, userId });
    }
  };
}

function toFinanceCategory(row: typeof financeCategories.$inferSelect): FinanceCategory {
  const c = omitUserId(row);
  return { ...c, monthlyBudgetCents: c.monthlyBudgetCents ?? undefined } as FinanceCategory;
}

export function createServerFinanceCategoriesRepository(userId: string): FinanceCategoriesRepository {
  const own = eq(financeCategories.userId, userId);
  const byId = (id: string) => and(eq(financeCategories.id, id), own);

  return {
    async list() {
      const result = await db.select().from(financeCategories).where(own);
      return result.map(toFinanceCategory);
    },
    
    async create(input: CreateFinanceCategoryInput) {
      const category: FinanceCategory = {
        ...input,
        monthlyBudgetCents: input.monthlyBudgetCents ?? undefined,
        id: createId(),
      };
      
      await db.insert(financeCategories).values({
        ...category,
        userId,
        monthlyBudgetCents: category.monthlyBudgetCents ?? null,
      });
      
      return category;
    },
    
    async update(id: string, patch: UpdateFinanceCategoryInput) {
      const currentArr = await db.select().from(financeCategories).where(byId(id));
      if (currentArr.length === 0) throw new Error(`Finance category ${id} not found`);
      const current = currentArr[0];

      const updated = {
        ...current,
        ...patch,
        monthlyBudgetCents: patch.monthlyBudgetCents !== undefined ? patch.monthlyBudgetCents : current.monthlyBudgetCents,
      };

      await db.update(financeCategories).set(updated).where(byId(id));

      return toFinanceCategory(updated);
    },
    
    async remove(id: string) {
      await db.transaction(async (tx) => {
        await tx.delete(financeCategories).where(byId(id));
        await tx
          .update(transactions)
          .set({ categoryId: null, updatedAt: nowIso() })
          .where(and(eq(transactions.categoryId, id), eq(transactions.userId, userId)));
      });
    }
  };
}


function toRecurringTransaction(row: typeof recurringTransactions.$inferSelect): RecurringTransaction {
  const { endMonth, ...rest } = omitUserId(row);
  return { ...rest, categoryId: rest.categoryId ?? null, ...(endMonth != null ? { endMonth } : {}) };
}

export class RecurringTransactionNotFoundError extends Error {
  constructor(id: string) {
    super(`Recurring transaction ${id} not found`);
  }
}

export function createServerRecurringTransactionsRepository(userId: string): RecurringTransactionsRepository {
  const own = eq(recurringTransactions.userId, userId);
  const byId = (id: string) => and(eq(recurringTransactions.id, id), own);

  return {
    async list() {
      const rows = await db.select().from(recurringTransactions).where(own);
      return rows.map(toRecurringTransaction);
    },

    async create(input) {
      const now = nowIso();
      const recurring: RecurringTransaction = {
        ...input,
        categoryId: await ownFinanceCategoryId(userId, input.categoryId),
        id: createId(),
        createdAt: now,
        updatedAt: now,
      };
      await db.insert(recurringTransactions).values({ ...recurring, userId, endMonth: recurring.endMonth ?? null });
      return recurring;
    },

    async update(id, patch) {
      const [current] = await db.select().from(recurringTransactions).where(byId(id));
      if (!current) throw new RecurringTransactionNotFoundError(id);

      const next = {
        ...toRecurringTransaction(current),
        ...patch,
        ...(patch.categoryId !== undefined ? { categoryId: await ownFinanceCategoryId(userId, patch.categoryId) } : {}),
        endMonth: patch.endMonth === null ? undefined : (patch.endMonth ?? current.endMonth ?? undefined),
        updatedAt: nowIso(),
      };
      // Revalida a combinação final (ex.: mês final antes do novo mês inicial).
      const updated = RecurringTransactionSchema.parse(next);
      await db
        .update(recurringTransactions)
        .set({ ...updated, endMonth: updated.endMonth ?? null })
        .where(byId(id));
      return updated;
    },

    async remove(id) {
      await db.transaction(async (tx) => {
        await tx.delete(recurringTransactions).where(byId(id));
        await tx
          .update(transactions)
          .set({ recurringId: null, updatedAt: nowIso() })
          .where(and(eq(transactions.recurringId, id), eq(transactions.userId, userId)));
      });
    },
  };
}
