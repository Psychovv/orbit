"use client";

import React, { useMemo, useState } from "react";
import { dataSource } from "@/config/data-source";
import { computeMonthlyMetrics, computeMonthlyTrend, projectMonthSpend } from "../domain/metrics";
import { toCents } from "../domain/money";
import {
  useCreateFinanceCategory,
  useCreateTransaction,
  useDeleteFinanceCategory,
  useDeleteTransactionWithUndo,
  useFinanceCategories,
  useTransactions,
  useUpdateFinanceCategory,
  useUpdateTransaction,
} from "../hooks/use-finance";
import type { CreateTransactionInput, Transaction } from "../domain/finance.schema";
import { useCreateRecurringTransaction } from "../hooks/use-recurring-transactions";
import { useFinanceViewState } from "../hooks/use-finance-view-state";
import { useFinanceAssistant } from "../hooks/use-finance-assistant";
import { AccountsOverview } from "./accounts-overview";
import { FinanceStats } from "./finance-stats";
import { MonthlyTrend } from "./monthly-trend";
import { useBankAccounts } from "../hooks/use-bank-connections";
import { SpendingBreakdown } from "./spending-breakdown";
import { TransactionsTable } from "./transactions-table";
import { AddTransactionModal, type TransactionFormDefaults } from "./add-transaction-modal";
import { ManageFinanceCategoriesModal } from "./manage-finance-categories-modal";
import { ManageRecurringModal } from "./manage-recurring-modal";
import { RecurringPanel } from "./recurring-panel";
import { SavingsGoalsPanel } from "./savings-goals-panel";
import { AssistantButton } from "@/features/assistant/components/assistant-button";
import { useAssistantAnswer } from "@/features/assistant/components/assistant-answer-dialog";
import { useAssistantReview } from "@/features/assistant/components/assistant-review-dialog";
import { Button } from "@/shared/ui/button";
import { PeriodNavigator, pickerInputClass } from "@/shared/ui/period-navigator";
import { ViewSkeleton } from "@/shared/ui/view-skeleton";
import {
  addMonths,
  formatDateKey,
  formatMonthYear,
  getYearMonthKey,
  monthRange,
  parseYearMonthKey,
  todayKey,
} from "@/shared/lib/date-utils";
import { Plus, Wallet, ShieldCheck, AlertTriangle, SlidersHorizontal, Repeat } from "lucide-react";

const TREND_MONTHS = 6;

type TransactionDraft =
  | { mode: "create"; defaults: TransactionFormDefaults }
  | { mode: "edit"; transactionId: string; defaults: TransactionFormDefaults };

export function FinanceView() {
  const { monthKey, isCurrentMonth, setMonthKey } = useFinanceViewState();
  const [draft, setDraft] = useState<TransactionDraft | null>(null);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [isRecurringOpen, setIsRecurringOpen] = useState(false);
  const review = useAssistantReview();
  const answer = useAssistantAnswer();

  const range = useMemo(() => monthRange(monthKey), [monthKey]);
  const trendRange = useMemo(() => {
    const end = parseYearMonthKey(monthKey);
    const start = addMonths(end, -(TREND_MONTHS - 1));
    return {
      from: formatDateKey(new Date(start.getFullYear(), start.getMonth(), 1)),
      to: range.to,
    };
  }, [monthKey, range.to]);
  const transactionsQuery = useTransactions(range);
  const trendQuery = useTransactions(trendRange);
  const categoriesQuery = useFinanceCategories();
  const accountsQuery = useBankAccounts(dataSource === "http");
  const createTransaction = useCreateTransaction();
  const updateTransaction = useUpdateTransaction();
  const deleteTransaction = useDeleteTransactionWithUndo();
  const createCategory = useCreateFinanceCategory();
  const updateCategory = useUpdateFinanceCategory();
  const deleteCategory = useDeleteFinanceCategory();
  const createRecurring = useCreateRecurringTransaction();
  /** Cadastra o fixo a partir do formulário e lança a transação deste mês já ligada a ele. */
  const createRecurringFromTransaction = (input: CreateTransactionInput) =>
    createRecurring.mutate(
      {
        description: input.description,
        amountCents: input.amountCents,
        type: input.type,
        categoryId: input.categoryId,
        paymentMethod: input.paymentMethod,
        dayOfMonth: Number(input.date.slice(8, 10)),
        startMonth: input.date.slice(0, 7),
      },
      { onSuccess: (recurring) => createTransaction.mutate({ ...input, recurringId: recurring.id }) }
    );
  const runAssistant = useFinanceAssistant({
    onSingleDraft: ({ amount, ...next }) =>
      setDraft({
        mode: "create",
        defaults: { ...next, amountCents: amount !== undefined ? toCents(amount) : undefined },
      }),
    review: review.request,
    showAnswer: answer.show,
  });

  const monthlyTransactions = useMemo(() => transactionsQuery.data ?? [], [transactionsQuery.data]);
  const categories = categoriesQuery.data ?? [];
  const metrics = useMemo(() => computeMonthlyMetrics(monthlyTransactions), [monthlyTransactions]);
  const trendPoints = useMemo(
    () => computeMonthlyTrend(trendQuery.data ?? [], monthKey, TREND_MONTHS),
    [trendQuery.data, monthKey]
  );
  const bankAccounts = useMemo(() => accountsQuery.data ?? [], [accountsQuery.data]);
  const pace = useMemo(() => {
    if (!isCurrentMonth) return null;
    const day = Number(todayKey().slice(8, 10));
    const days = Number(range.to.slice(8, 10));
    return projectMonthSpend(metrics.expenseCents, day, days);
  }, [isCurrentMonth, metrics.expenseCents, range.to]);
  const currentMonthDate = parseYearMonthKey(monthKey);
  const monthTone =
    metrics.incomeCents === 0 && metrics.expenseCents === 0 ? null : metrics.savedCents >= 0 ? "saved" : "over";

  const shiftMonth = (delta: number) => setMonthKey(getYearMonthKey(addMonths(currentMonthDate, delta)));
  const openAddModal = () =>
    setDraft({ mode: "create", defaults: { date: isCurrentMonth ? todayKey() : `${monthKey}-01` } });
  const openEditModal = (tx: Transaction) =>
    setDraft({
      mode: "edit",
      transactionId: tx.id,
      defaults: {
        description: tx.description,
        amountCents: tx.amountCents,
        type: tx.type,
        categoryId: tx.categoryId ?? undefined,
        date: tx.date,
        paymentMethod: tx.paymentMethod,
        notes: tx.notes,
      },
    });

  if (transactionsQuery.isPending || categoriesQuery.isPending || (dataSource === "http" && accountsQuery.isPending)) {
    return <ViewSkeleton />;
  }

  return (
    <div className="space-y-5">
      {/* Top Banner & Quick Action */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Wallet className="w-5 h-5 text-brand" />
              <span>Planejamento Financeiro</span>
            </h2>
            {monthTone === "saved" ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-400/30">
                <ShieldCheck className="w-3.5 h-3.5" />
                Sobrou
              </span>
            ) : null}
            {monthTone === "over" ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-400/30">
                <AlertTriangle className="w-3.5 h-3.5" />
                No vermelho
              </span>
            ) : null}
          </div>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            O que entrou, para onde foi e quanto sobrou. Pagamento de fatura não conta de novo.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsCategoriesOpen(true)}
            className="h-9.5 text-xs text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400" />
            <span className="hidden sm:inline">Categorias</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsRecurringOpen(true)}
            className="h-9.5 text-xs text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            <Repeat className="w-3.5 h-3.5 text-zinc-400" />
            <span className="hidden sm:inline">Fixos</span>
          </Button>
          <AssistantButton
            title="Orbit AI - Finanças"
            placeholder="Ex: Gastei 45 no McDonald's no cartão..."
            onSubmit={runAssistant}
          />
          <Button variant="primary" onClick={openAddModal} className="h-9.5 text-xs px-4">
            <Plus className="w-4 h-4" />
            <span>Nova Transação</span>
          </Button>
        </div>
      </div>

      <PeriodNavigator
        label={formatMonthYear(currentMonthDate)}
        prevTitle="Mês anterior"
        nextTitle="Próximo mês"
        onPrev={() => shiftMonth(-1)}
        onNext={() => shiftMonth(1)}
        isCurrent={isCurrentMonth}
        resetLabel="Mês atual"
        currentLabel="Mês vigente"
        onReset={() => setMonthKey(getYearMonthKey(new Date()))}
      >
        <input
          type="month"
          value={monthKey}
          onChange={(e) => {
            if (e.target.value) setMonthKey(e.target.value);
          }}
          title="Selecionar mês específico"
          aria-label="Selecionar mês específico"
          className={pickerInputClass}
        />
      </PeriodNavigator>

      {dataSource === "http" && bankAccounts.length > 0 ? <AccountsOverview accounts={bankAccounts} /> : null}

      <FinanceStats
        metrics={metrics}
        monthLabel={formatMonthYear(currentMonthDate).toLowerCase()}
        pace={pace ? { day: Number(todayKey().slice(8, 10)), days: Number(range.to.slice(8, 10)), ...pace } : null}
      />

      <RecurringPanel
        monthKey={monthKey}
        monthLabel={formatMonthYear(currentMonthDate).toLowerCase()}
        savedCents={metrics.savedCents}
        categories={categories}
        onManage={() => setIsRecurringOpen(true)}
      />

      <SavingsGoalsPanel />

      <MonthlyTrend points={trendPoints} activeMonthKey={monthKey} onSelectMonth={setMonthKey} />

      <SpendingBreakdown
        categories={categories}
        transactions={monthlyTransactions}
        onEditBudgets={() => setIsCategoriesOpen(true)}
      />

      {/* Transactions Table & History for the selected month */}
      <TransactionsTable
        transactions={monthlyTransactions}
        categories={categories}
        onEditTransaction={openEditModal}
        onDeleteTransaction={deleteTransaction}
        monthKey={monthKey}
      />

      <AddTransactionModal
        isOpen={draft !== null}
        onClose={() => setDraft(null)}
        categories={categories}
        defaults={draft?.defaults ?? {}}
        formKey={draft?.mode === "edit" ? draft.transactionId : "create"}
        mode={draft?.mode ?? "create"}
        onSubmit={(input, { repeatMonthly }) => {
          if (draft?.mode === "edit") {
            updateTransaction.mutate({
              id: draft.transactionId,
              patch: { ...input, notes: input.notes ?? null },
            });
            return;
          }
          if (repeatMonthly) {
            createRecurringFromTransaction(input);
            return;
          }
          createTransaction.mutate(input);
        }}
      />

      <ManageFinanceCategoriesModal
        isOpen={isCategoriesOpen}
        onClose={() => setIsCategoriesOpen(false)}
        categories={categories}
        onCreate={(input) => createCategory.mutate(input)}
        onUpdate={(id, patch) => updateCategory.mutate({ id, patch })}
        onDelete={(id) => deleteCategory.mutate(id)}
      />

      <ManageRecurringModal
        isOpen={isRecurringOpen}
        onClose={() => setIsRecurringOpen(false)}
        categories={categories}
      />

      {review.dialog}
      {answer.dialog}
    </div>
  );
}
