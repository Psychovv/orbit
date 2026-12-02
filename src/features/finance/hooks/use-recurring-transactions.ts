"use client";

import { useMemo } from "react";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { repositories } from "@/config/data-source";
import { monthRange } from "@/shared/lib/date-utils";
import { toast, toastMutationError } from "@/shared/ui/toast";
import type {
  CreateRecurringTransactionInput,
  Transaction,
  UpdateRecurringTransactionInput,
} from "../domain/finance.schema";
import {
  pendingRecurringForMonth,
  recurringToTransactionInput,
  type PendingRecurring,
} from "../domain/recurring";
import { useTransactions } from "./use-finance";

const RECURRING = "recurring-transactions";
const TRANSACTIONS = "transactions";

export const recurringTransactionsQuery = () =>
  queryOptions({
    queryKey: [RECURRING],
    queryFn: () => repositories.recurringTransactions.list(),
  });

export function useRecurringTransactions() {
  return useQuery(recurringTransactionsQuery());
}

/** Lançamentos fixos do mês (YYYY-MM) que ainda não viraram transação. `null` enquanto carrega. */
export function usePendingRecurring(monthKey: string): PendingRecurring[] | null {
  const range = useMemo(() => monthRange(monthKey), [monthKey]);
  const recurringQuery = useRecurringTransactions();
  const transactionsQuery = useTransactions(range);
  const loaded = recurringQuery.data && transactionsQuery.data && !transactionsQuery.isPlaceholderData;
  return useMemo(
    () => (loaded ? pendingRecurringForMonth(recurringQuery.data!, transactionsQuery.data!, monthKey) : null),
    [loaded, recurringQuery.data, transactionsQuery.data, monthKey]
  );
}

export function useCreateRecurringTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateRecurringTransactionInput) => repositories.recurringTransactions.create(input),
    onError: (error) => toastMutationError("Não foi possível salvar o lançamento fixo", error),
    onSettled: () => queryClient.invalidateQueries({ queryKey: [RECURRING] }),
  });
}

export function useUpdateRecurringTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: UpdateRecurringTransactionInput }) =>
      repositories.recurringTransactions.update(id, patch),
    onError: (error) => toastMutationError("Não foi possível atualizar o lançamento fixo", error),
    onSettled: () => queryClient.invalidateQueries({ queryKey: [RECURRING] }),
  });
}

export function useDeleteRecurringTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repositories.recurringTransactions.remove(id),
    onError: (error) => toastMutationError("Não foi possível excluir o lançamento fixo", error),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: [RECURRING] }),
        queryClient.invalidateQueries({ queryKey: [TRANSACTIONS] }),
      ]),
  });
}

/**
 * Lança lançamentos fixos pendentes como transações, com "Desfazer" que exclui o que foi criado.
 * Se parte falhar, o que deu certo fica e o erro aparece num toast.
 */
export function useLaunchRecurring() {
  const queryClient = useQueryClient();
  const launch = useMutation({
    mutationFn: async (pending: PendingRecurring[]) => {
      const results = await Promise.allSettled(
        pending.map((item) => repositories.transactions.create(recurringToTransactionInput(item)))
      );
      const created = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
      const failure = results.find((r): r is PromiseRejectedResult => r.status === "rejected");
      return { created, failure: failure?.reason as unknown };
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: [TRANSACTIONS] }),
  });
  const undo = useMutation({
    mutationFn: (created: Transaction[]) =>
      Promise.all(created.map((tx) => repositories.transactions.remove(tx.id))),
    onError: (error) => toastMutationError("Não foi possível desfazer", error),
    onSettled: () => queryClient.invalidateQueries({ queryKey: [TRANSACTIONS] }),
  });

  const run = (pending: PendingRecurring[]) => {
    if (pending.length === 0) return;
    launch.mutate(pending, {
      onSuccess: ({ created, failure }) => {
        if (failure) toastMutationError("Alguns lançamentos fixos não foram lançados", failure);
        if (created.length === 0) return;
        toast({
          tone: "success",
          message:
            created.length === 1
              ? `${created[0].description} lançado`
              : `${created.length} lançamentos fixos lançados`,
          action: { label: "Desfazer", onClick: () => undo.mutate(created) },
        });
      },
      onError: (error) => toastMutationError("Não foi possível lançar", error),
    });
  };

  return { launch: run, isPending: launch.isPending };
}
