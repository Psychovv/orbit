"use client";

import React, { useState } from "react";
import { ArrowDownRight, ArrowUpRight, Check, Pencil, Plus, Repeat, Trash2 } from "lucide-react";
import { Dialog } from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import { formatShortMonth, getYearMonthKey } from "@/shared/lib/date-utils";
import {
  PAYMENT_METHOD_LABELS,
  type CreateRecurringTransactionInput,
  type FinanceCategory,
  type PaymentMethod,
  type RecurringTransaction,
  type TransactionType,
} from "../domain/finance.schema";
import { centsToInput, formatBRL, parseAmountInput } from "../domain/money";
import {
  useCreateRecurringTransaction,
  useDeleteRecurringTransaction,
  useRecurringTransactions,
  useUpdateRecurringTransaction,
} from "../hooks/use-recurring-transactions";

interface ManageRecurringModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: FinanceCategory[];
}

const PAYMENT_METHODS = Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[];

const selectClass =
  "flex h-11 w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/40 px-3 text-sm text-zinc-900 dark:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/20";
const labelClass = "text-xs font-semibold text-zinc-600 dark:text-zinc-300 uppercase tracking-wider";

export function ManageRecurringModal({ isOpen, onClose, categories }: ManageRecurringModalProps) {
  const { data: recurrings = [] } = useRecurringTransactions();
  const createRecurring = useCreateRecurringTransaction();
  const updateRecurring = useUpdateRecurringTransaction();
  const deleteRecurring = useDeleteRecurringTransaction();
  /** `"new"` abre o formulário vazio; um id abre a edição daquele lançamento. */
  const [editing, setEditing] = useState<string | null>(null);

  const categoriesById = new Map(categories.map((c) => [c.id, c]));
  const sorted = [...recurrings].sort(
    (a, b) => a.type.localeCompare(b.type) || a.dayOfMonth - b.dayOfMonth || a.description.localeCompare(b.description)
  );
  const current = editing && editing !== "new" ? recurrings.find((r) => r.id === editing) : undefined;

  const handleSave = (input: CreateRecurringTransactionInput) => {
    const done = { onSuccess: () => setEditing(null) };
    if (current) updateRecurring.mutate({ id: current.id, patch: { ...input, endMonth: input.endMonth ?? null } }, done);
    else createRecurring.mutate(input, done);
  };

  const handleDelete = (recurring: RecurringTransaction) => {
    if (!window.confirm(`Excluir "${recurring.description}"? O que já foi lançado continua no extrato.`)) return;
    deleteRecurring.mutate(recurring.id);
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={() => {
        setEditing(null);
        onClose();
      }}
      title="Lançamentos fixos"
      description="Aluguel, salário, assinaturas: o que se repete todo mês. Você lança com um clique na tela de finanças."
      className="max-w-lg max-h-[90vh] overflow-y-auto"
    >
      {editing ? (
        <RecurringForm
          key={editing}
          categories={categories}
          initial={current}
          saving={createRecurring.isPending || updateRecurring.isPending}
          onCancel={() => setEditing(null)}
          onSave={handleSave}
        />
      ) : (
        <div className="space-y-3">
          {sorted.length === 0 && (
            <p className="rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 px-4 py-6 text-center text-sm text-zinc-500">
              Nenhum lançamento fixo ainda.
            </p>
          )}
          <ul className="space-y-2">
            {sorted.map((recurring) => {
              const category = recurring.categoryId ? categoriesById.get(recurring.categoryId) : undefined;
              return (
                <li
                  key={recurring.id}
                  className="flex items-center gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/60 dark:bg-zinc-900/30 px-3 py-2.5"
                >
                  <span className="text-lg" aria-hidden>
                    {category?.icon ?? "🔁"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {recurring.description}
                    </p>
                    <p className="text-xs text-zinc-500">
                      Todo dia {recurring.dayOfMonth} · {PAYMENT_METHOD_LABELS[recurring.paymentMethod]}
                      {recurring.endMonth && ` · até ${formatShortMonth(recurring.endMonth)}`}
                    </p>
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
                  <button
                    type="button"
                    onClick={() => setEditing(recurring.id)}
                    className="cursor-pointer rounded-lg p-1.5 text-zinc-400 hover:bg-brand/10 hover:text-brand"
                    title="Editar"
                    aria-label={`Editar ${recurring.description}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(recurring)}
                    className="cursor-pointer rounded-lg p-1.5 text-zinc-400 hover:bg-rose-500/10 hover:text-rose-500"
                    title="Excluir"
                    aria-label={`Excluir ${recurring.description}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
          <Button type="button" variant="secondary" className="w-full" onClick={() => setEditing("new")}>
            <Plus className="h-4 w-4" />
            Novo lançamento fixo
          </Button>
        </div>
      )}
    </Dialog>
  );
}

function firstCategoryOf(categories: FinanceCategory[], type: TransactionType, preferredId?: string | null) {
  const ofType = categories.filter((c) => c.type === type);
  return (ofType.find((c) => c.id === preferredId) ?? ofType[0])?.id ?? null;
}

function RecurringForm({
  categories,
  initial,
  saving,
  onCancel,
  onSave,
}: {
  categories: FinanceCategory[];
  initial?: RecurringTransaction;
  saving: boolean;
  onCancel: () => void;
  onSave: (input: CreateRecurringTransactionInput) => void;
}) {
  const [type, setType] = useState<TransactionType>(initial?.type ?? "expense");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [amountStr, setAmountStr] = useState(initial ? centsToInput(initial.amountCents) : "");
  const [categoryId, setCategoryId] = useState<string | null>(() =>
    firstCategoryOf(categories, initial?.type ?? "expense", initial?.categoryId)
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(initial?.paymentMethod ?? "pix");
  const [dayOfMonth, setDayOfMonth] = useState(String(initial?.dayOfMonth ?? new Date().getDate()));
  const [startMonth, setStartMonth] = useState(initial?.startMonth ?? getYearMonthKey(new Date()));
  const [endMonth, setEndMonth] = useState(initial?.endMonth ?? "");
  const [error, setError] = useState<string | null>(null);

  const handleTypeChange = (next: TransactionType) => {
    setType(next);
    setCategoryId(firstCategoryOf(categories, next));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountCents = parseAmountInput(amountStr);
    const day = Number(dayOfMonth);
    if (!description.trim() || amountCents === null || amountCents <= 0) {
      setError("Preencha a descrição e um valor maior que zero.");
      return;
    }
    if (!Number.isInteger(day) || day < 1 || day > 31) {
      setError("O dia precisa estar entre 1 e 31.");
      return;
    }
    if (endMonth && endMonth < startMonth) {
      setError("O mês final não pode ser antes do inicial.");
      return;
    }
    onSave({
      description: description.trim(),
      amountCents,
      type,
      categoryId,
      paymentMethod,
      dayOfMonth: day,
      startMonth,
      endMonth: endMonth || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-2 rounded-xl border border-zinc-200/80 bg-zinc-100/80 p-1 dark:border-zinc-800/80 dark:bg-zinc-900/80">
        {(["expense", "income"] as const).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => handleTypeChange(option)}
            className={cn(
              "flex cursor-pointer items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition-all",
              type === option
                ? option === "expense"
                  ? "bg-rose-500 text-white shadow-sm"
                  : "bg-emerald-600 text-white shadow-sm"
                : "text-zinc-600 dark:text-zinc-400"
            )}
          >
            {option === "expense" ? <ArrowDownRight className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
            {option === "expense" ? "Despesa fixa" : "Receita fixa"}
          </button>
        ))}
      </div>

      <Input
        label="Descrição"
        placeholder="ex: Aluguel, Salário, Academia..."
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        maxLength={200}
        required
      />

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Valor (R$)"
          type="number"
          step="0.01"
          min="0.01"
          placeholder="0,00"
          value={amountStr}
          onChange={(e) => setAmountStr(e.target.value)}
          required
        />
        <Input
          label="Dia do mês"
          type="number"
          min={1}
          max={31}
          value={dayOfMonth}
          onChange={(e) => setDayOfMonth(e.target.value)}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className={labelClass} htmlFor="recurring-category">
            Categoria
          </label>
          <select
            id="recurring-category"
            value={categoryId ?? ""}
            onChange={(e) => setCategoryId(e.target.value || null)}
            className={selectClass}
          >
            {categories
              .filter((c) => c.type === type)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.name}
                </option>
              ))}
            <option value="">Sem categoria</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label className={labelClass} htmlFor="recurring-payment">
            Pagamento
          </label>
          <select
            id="recurring-payment"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
            className={selectClass}
          >
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {PAYMENT_METHOD_LABELS[method]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Começa em"
          type="month"
          value={startMonth}
          onChange={(e) => e.target.value && setStartMonth(e.target.value)}
          required
        />
        <Input
          label="Termina em (opcional)"
          type="month"
          value={endMonth}
          min={startMonth}
          onChange={(e) => setEndMonth(e.target.value)}
        />
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-rose-500">
          {error}
        </p>
      )}

      <div className="flex items-center justify-end gap-3 pt-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Voltar
        </Button>
        <Button type="submit" disabled={saving}>
          {initial ? <Check className="h-4 w-4" /> : <Repeat className="h-4 w-4" />}
          {initial ? "Salvar alterações" : "Criar lançamento fixo"}
        </Button>
      </div>
    </form>
  );
}
