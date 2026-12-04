"use client";

import React, { useState, useMemo } from "react";
import { PAYMENT_METHOD_LABELS, type FinanceCategory, type Transaction } from "../domain/finance.schema";
import { formatBRL } from "../domain/money";
import { formatShortDate } from "@/shared/lib/date-utils";
import { GlowCard } from "@/shared/effects/glow-card";
import { SegmentedControl } from "@/shared/ui/segmented-control";
import {
  Search,
  ArrowUpRight,
  ArrowDownRight,
  Pencil,
  Trash2,
  Calendar,
  CreditCard,
  Landmark,
  Layers,
  Download,
} from "lucide-react";
import { transactionsCsvFilename, transactionsToCsv } from "../domain/csv-export";
import { downloadText } from "@/shared/lib/download";
import { NubankIcon } from "./nubank-icon";
import { cn } from "@/shared/lib/utils";

interface TransactionsTableProps {
  transactions: Transaction[];
  categories: FinanceCategory[];
  onEditTransaction: (transaction: Transaction) => void;
  onDeleteTransaction: (transaction: Transaction) => void;
  /** Mês exibido (YYYY-MM), para o nome do arquivo exportado. */
  monthKey: string;
}

const TYPE_FILTER_OPTIONS = [
  { value: "all", label: "Todas", activeClassName: "bg-brand text-white shadow-xs" },
  {
    value: "income",
    label: "Receitas",
    icon: ArrowUpRight,
    activeClassName: "bg-emerald-500 text-white shadow-xs",
    hoverClassName: "hover:text-emerald-500",
  },
  {
    value: "expense",
    label: "Despesas",
    icon: ArrowDownRight,
    activeClassName: "bg-rose-500 text-white shadow-xs",
    hoverClassName: "hover:text-rose-500",
  },
] as const;

type MethodFilter = "all" | "pix" | "cartao" | "conta";

const METHOD_FILTER_OPTIONS = [
  { value: "all", label: "Tudo" },
  { value: "pix", label: "PIX" },
  { value: "cartao", label: "Cartão" },
  { value: "conta", label: "Conta" },
] as const;

function matchesMethod(tx: Transaction, filter: MethodFilter): boolean {
  if (filter === "all") return true;
  if (filter === "pix") return tx.paymentMethod === "pix";
  if (filter === "cartao") return tx.paymentMethod === "cartao";
  return tx.paymentMethod !== "pix" && tx.paymentMethod !== "cartao" && tx.countsInBalance !== false;
}

export function TransactionsTable({
  transactions,
  categories,
  onEditTransaction,
  onDeleteTransaction,
  monthKey,
}: TransactionsTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "income" | "expense">("all");
  const [methodFilter, setMethodFilter] = useState<MethodFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [showBillPayments, setShowBillPayments] = useState(false);

  const categoriesMap = useMemo(() => {
    const map = new Map<string, FinanceCategory>();
    categories.forEach((cat) => map.set(cat.id, cat));
    return map;
  }, [categories]);

  const billPaymentCount = useMemo(
    () => transactions.filter((tx) => tx.countsInBalance === false).length,
    [transactions]
  );

  const filteredTransactions = useMemo(() => {
    return transactions
      .filter((tx) => {
        if (!showBillPayments && tx.countsInBalance === false) return false;
        if (typeFilter !== "all" && tx.type !== typeFilter) return false;
        if (!matchesMethod(tx, methodFilter)) return false;
        if (categoryFilter !== "all" && tx.categoryId !== categoryFilter) return false;
        if (searchTerm.trim()) {
          const term = searchTerm.toLowerCase();
          const matchDesc = tx.description.toLowerCase().includes(term);
          const matchNotes = tx.notes?.toLowerCase().includes(term);
          if (!matchDesc && !matchNotes) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, typeFilter, methodFilter, categoryFilter, searchTerm, showBillPayments]);

  return (
    <GlowCard className="p-6 space-y-5">
      {/* Top Filter & Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Layers className="w-5 h-5 text-brand" />
            <span>Lançamentos do mês</span>
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            {filteredTransactions.length} de {showBillPayments ? transactions.length : transactions.length - billPaymentCount} lançamentos
            {billPaymentCount > 0 ? (
              <>
                {" · "}
                <button
                  type="button"
                  onClick={() => setShowBillPayments((current) => !current)}
                  className="font-medium text-brand hover:underline dark:text-brand-soft"
                >
                  {showBillPayments
                    ? "ocultar pagamentos de fatura"
                    : `${billPaymentCount} ${billPaymentCount === 1 ? "pagamento de fatura oculto" : "pagamentos de fatura ocultos"}`}
                </button>
              </>
            ) : null}
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={filteredTransactions.length === 0}
            onClick={() =>
              downloadText(
                transactionsCsvFilename(monthKey),
                transactionsToCsv(filteredTransactions, categories),
                "text/csv;charset=utf-8"
              )
            }
            title="Baixar os lançamentos filtrados em CSV (Excel, Google Sheets)"
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-200 px-3 text-xs font-medium text-zinc-600 transition-colors hover:border-brand/40 hover:text-brand disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-800 dark:text-zinc-300"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar CSV
          </button>
          {/* Search Input */}
          <div className="relative min-w-[200px] flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar transação..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-9 pl-9 pr-3 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800 focus:outline-none focus:ring-2 focus:ring-brand/20 text-zinc-800 dark:text-zinc-200 placeholder:text-zinc-400"
            />
          </div>

          <SegmentedControl
            label="Filtrar por tipo"
            value={typeFilter}
            options={TYPE_FILTER_OPTIONS}
            onChange={setTypeFilter}
          />

          <SegmentedControl
            label="Filtrar por forma"
            value={methodFilter}
            options={METHOD_FILTER_OPTIONS}
            onChange={setMethodFilter}
          />

          {/* Category Dropdown Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 px-3 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800 focus:outline-none focus:ring-2 focus:ring-brand/20 text-zinc-800 dark:text-zinc-200 cursor-pointer"
          >
            <option value="all">Todas as Categorias</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.icon} {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Transactions Table / List */}
      <div className="overflow-hidden rounded-xl border border-zinc-200/80 dark:border-zinc-800/80">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50/80 dark:bg-zinc-900/60 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider border-b border-zinc-200/80 dark:border-zinc-800/80">
              <tr>
                <th className="py-3 px-4">Transação</th>
                <th className="py-3 px-4">Categoria</th>
                <th className="py-3 px-4">Data</th>
                <th className="py-3 px-4">Pagamento</th>
                <th className="py-3 px-4 text-right">Valor</th>
                <th className="py-3 px-4 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-zinc-400 dark:text-zinc-500">
                    {billPaymentCount > 0 && !showBillPayments && filteredTransactions.length === 0 && transactions.length === billPaymentCount ? (
                      <>
                        <p className="text-sm font-medium">Só há pagamento de fatura neste mês</p>
                        <p className="text-xs mt-1">Isso não é um gasto novo. O link acima mostra esses lançamentos.</p>
                      </>
                    ) : (
                      <>
                        <p className="text-sm font-medium">Nenhuma transação encontrada</p>
                        <p className="text-xs mt-1">Ajuste os filtros ou cadastre um novo lançamento.</p>
                      </>
                    )}
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => {
                  const cat = tx.categoryId ? categoriesMap.get(tx.categoryId) : undefined;
                  const isIncome = tx.type === "income";

                  return (
                    <tr
                      key={tx.id}
                      className="group hover:bg-zinc-50/60 dark:hover:bg-zinc-900/30 transition-colors"
                    >
                      {/* Description & Notes */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
                              isIncome
                                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-400/30"
                                : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-400/30"
                            )}
                          >
                            {isIncome ? (
                              <ArrowUpRight className="w-4 h-4" />
                            ) : (
                              <ArrowDownRight className="w-4 h-4" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5 font-semibold text-zinc-800 dark:text-zinc-200 text-sm">
                              {tx.institution === "Nubank" ? (
                                <NubankIcon className="h-4 w-4 shrink-0" />
                              ) : tx.externalId ? (
                                <Landmark className="h-3.5 w-3.5 shrink-0 text-zinc-400" aria-label={tx.institution ?? "Importado do banco"} />
                              ) : null}
                              {tx.description}
                              {tx.countsInBalance === false && (
                                <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                                  Fatura
                                </span>
                              )}
                            </div>
                            {tx.notes && !tx.notes.startsWith("Importado de") && (
                              <div className="text-[11px] text-zinc-400 dark:text-zinc-500">
                                {tx.notes}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Category Badge */}
                      <td className="py-3.5 px-4">
                        {cat ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium bg-zinc-100 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 border border-zinc-200/60 dark:border-zinc-700/60">
                            <span>{cat.icon}</span>
                            <span>{cat.name}</span>
                          </span>
                        ) : (
                          <span className="text-xs text-zinc-400">Geral</span>
                        )}
                      </td>

                      {/* Date */}
                      <td className="py-3.5 px-4 text-xs text-zinc-600 dark:text-zinc-400 font-mono whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                          <span>{formatShortDate(tx.date)}</span>
                        </div>
                      </td>

                      {/* Payment Method */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800/60 px-2 py-0.5 rounded-md">
                          <CreditCard className="w-3 h-3 text-zinc-400" />
                          <span>{PAYMENT_METHOD_LABELS[tx.paymentMethod]}</span>
                        </span>
                      </td>

                      {/* Amount */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono font-bold text-sm">
                        <span
                          className={cn(
                            tx.countsInBalance === false
                              ? "text-zinc-400 dark:text-zinc-500"
                              : isIncome
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                          )}
                        >
                          {tx.countsInBalance === false ? "" : isIncome ? "+" : "-"} {formatBRL(tx.amountCents)}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex items-center justify-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => onEditTransaction(tx)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-brand hover:bg-brand/10 transition-all cursor-pointer"
                            title="Editar lançamento"
                            aria-label={`Editar ${tx.description}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTransaction(tx)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all cursor-pointer"
                            title="Excluir lançamento"
                            aria-label={`Excluir ${tx.description}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </GlowCard>
  );
}
