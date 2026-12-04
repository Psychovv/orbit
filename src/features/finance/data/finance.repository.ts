import type { DateRange } from "@/shared/lib/date-utils";
import type { CreateSavingsGoalInput, SavingsGoal, UpdateSavingsGoalInput } from "../domain/goals";
import type {
  CreateFinanceCategoryInput,
  CreateTransactionInput,
  CreateRecurringTransactionInput,
  FinanceCategory,
  RecurringTransaction,
  Transaction,
  UpdateRecurringTransactionInput,
  UpdateFinanceCategoryInput,
  UpdateTransactionInput,
} from "../domain/finance.schema";

export interface TransactionsRepository {
  /** Sem `range`, retorna todas as transações. */
  list(range?: DateRange): Promise<Transaction[]>;
  create(input: CreateTransactionInput): Promise<Transaction>;
  update(id: string, patch: UpdateTransactionInput): Promise<Transaction>;
  remove(id: string): Promise<void>;
  /** Regrava uma transação excluída com o mesmo id (desfazer). */
  restore(transaction: Transaction): Promise<Transaction>;
}

export interface FinanceCategoriesRepository {
  list(): Promise<FinanceCategory[]>;
  create(input: CreateFinanceCategoryInput): Promise<FinanceCategory>;
  update(id: string, patch: UpdateFinanceCategoryInput): Promise<FinanceCategory>;
  /** Transações da categoria removida ficam sem categoria (`categoryId: null`). */
  remove(id: string): Promise<void>;
}

export interface RecurringTransactionsRepository {
  list(): Promise<RecurringTransaction[]>;
  create(input: CreateRecurringTransactionInput): Promise<RecurringTransaction>;
  update(id: string, patch: UpdateRecurringTransactionInput): Promise<RecurringTransaction>;
  /** As transações já lançadas continuam no extrato, só perdem o vínculo. */
  remove(id: string): Promise<void>;
}

export interface SavingsGoalsRepository {
  list(): Promise<SavingsGoal[]>;
  create(input: CreateSavingsGoalInput): Promise<SavingsGoal>;
  update(id: string, patch: UpdateSavingsGoalInput): Promise<SavingsGoal>;
  remove(id: string): Promise<void>;
}
