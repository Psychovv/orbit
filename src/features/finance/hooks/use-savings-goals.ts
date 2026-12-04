"use client";

import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { repositories } from "@/config/data-source";
import { toast, toastMutationError } from "@/shared/ui/toast";
import {
  applyGoalDeposit,
  type CreateSavingsGoalInput,
  type SavingsGoal,
  type UpdateSavingsGoalInput,
} from "../domain/goals";
import { formatBRL } from "../domain/money";

const GOALS = "savings-goals";

export const savingsGoalsQuery = () =>
  queryOptions({
    queryKey: [GOALS],
    queryFn: () => repositories.savingsGoals.list(),
  });

export function useSavingsGoals() {
  return useQuery(savingsGoalsQuery());
}

export function useCreateSavingsGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateSavingsGoalInput) => repositories.savingsGoals.create(input),
    onError: (error) => toastMutationError("Não foi possível criar a meta", error),
    onSettled: () => queryClient.invalidateQueries({ queryKey: [GOALS] }),
  });
}

export function useUpdateSavingsGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: UpdateSavingsGoalInput }) =>
      repositories.savingsGoals.update(id, patch),
    onMutate: async ({ id, patch }) => {
      await queryClient.cancelQueries({ queryKey: [GOALS] });
      const previous = queryClient.getQueryData<SavingsGoal[]>([GOALS]);
      queryClient.setQueryData<SavingsGoal[]>([GOALS], (goals) =>
        goals?.map((g) => {
          if (g.id !== id) return g;
          const { deadline, ...rest } = patch;
          const next: SavingsGoal = { ...g, ...rest };
          if (deadline === null) delete next.deadline;
          else if (deadline !== undefined) next.deadline = deadline;
          return next;
        })
      );
      return () => queryClient.setQueryData([GOALS], previous);
    },
    onError: (error, _vars, rollback) => {
      rollback?.();
      toastMutationError("Não foi possível atualizar a meta", error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: [GOALS] }),
  });
}

/** Guarda (valor positivo) ou retira (negativo) dinheiro da meta, com "Desfazer". */
export function useGoalDeposit() {
  const update = useUpdateSavingsGoal();
  return (goal: SavingsGoal, deltaCents: number) => {
    const savedCents = applyGoalDeposit(goal, deltaCents);
    if (savedCents === goal.savedCents) return;
    update.mutate(
      { id: goal.id, patch: { savedCents } },
      {
        onSuccess: (updated) => {
          const reached = updated.savedCents >= updated.targetCents && goal.savedCents < goal.targetCents;
          toast({
            message: reached
              ? `Meta alcançada: ${goal.name}!`
              : deltaCents > 0
                ? `${formatBRL(deltaCents)} guardados`
                : `${formatBRL(goal.savedCents - savedCents)} retirados`,
            description: reached ? undefined : `${goal.name}: ${formatBRL(updated.savedCents)}`,
            tone: reached ? "success" : undefined,
            action: { label: "Desfazer", onClick: () => update.mutate({ id: goal.id, patch: { savedCents: goal.savedCents } }) },
          });
        },
      }
    );
  };
}

/** Exclui a meta; "Desfazer" recria com os mesmos dados. */
export function useDeleteSavingsGoal() {
  const queryClient = useQueryClient();
  const create = useCreateSavingsGoal();
  const mutation = useMutation({
    mutationFn: (goal: SavingsGoal) => repositories.savingsGoals.remove(goal.id),
    onMutate: async (goal) => {
      await queryClient.cancelQueries({ queryKey: [GOALS] });
      const previous = queryClient.getQueryData<SavingsGoal[]>([GOALS]);
      queryClient.setQueryData<SavingsGoal[]>([GOALS], (goals) => goals?.filter((g) => g.id !== goal.id));
      return () => queryClient.setQueryData([GOALS], previous);
    },
    onSuccess: (_v, goal) =>
      toast({
        message: "Meta excluída",
        description: goal.name,
        action: {
          label: "Desfazer",
          onClick: () =>
            create.mutate({
              name: goal.name,
              icon: goal.icon,
              color: goal.color,
              targetCents: goal.targetCents,
              savedCents: goal.savedCents,
              deadline: goal.deadline,
            }),
        },
      }),
    onError: (error, _goal, rollback) => {
      rollback?.();
      toastMutationError("Não foi possível excluir a meta", error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: [GOALS] }),
  });
  return (goal: SavingsGoal) => mutation.mutate(goal);
}
