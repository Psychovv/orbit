"use client";

import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { repositories } from "@/config/data-source";
import { isInRange, type DateRange } from "@/shared/lib/date-utils";
import { createId, nowIso } from "@/shared/lib/id";
import { patchRangedLists, rangedListKey } from "@/shared/lib/query-cache";
import { toastMutationError } from "@/shared/ui/toast";
import type {
  CreateHabitInput,
  Habit,
  HabitCheckin,
  UpdateHabitInput,
} from "../domain/habit.schema";
import { isCheckinComplete } from "../domain/habit.streak";

const HABITS = "habits";
const HABIT_CHECKINS = "habit-checkins";

export const habitsQuery = (includeArchived = false) =>
  queryOptions({
    queryKey: [HABITS, "list", includeArchived ? "all" : "active"],
    queryFn: () => repositories.habits.list(includeArchived),
  });

export const habitCheckinsQuery = (range: DateRange) =>
  queryOptions({
    queryKey: rangedListKey(HABIT_CHECKINS, range),
    queryFn: () => repositories.habitCheckins.list(range),
  });

export function useHabits(includeArchived = false) {
  return useQuery({ ...habitsQuery(includeArchived), placeholderData: keepPreviousData });
}

export function useHabitCheckins(range: DateRange) {
  return useQuery({ ...habitCheckinsQuery(range), placeholderData: keepPreviousData });
}

function invalidateHabits(queryClient: ReturnType<typeof useQueryClient>) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: [HABITS] }),
    queryClient.invalidateQueries({ queryKey: [HABIT_CHECKINS] }),
  ]);
}

export function useCreateHabit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateHabitInput) => repositories.habits.create(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: [HABITS] });
      const now = nowIso();
      const optimistic: Habit = {
        ...input,
        id: `temp-${createId()}`,
        archivedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      const snapshots = queryClient.getQueriesData<Habit[]>({ queryKey: [HABITS] });
      for (const [key] of snapshots) {
        queryClient.setQueryData<Habit[]>(key, (habits) =>
          habits ? [optimistic, ...habits] : [optimistic]
        );
      }
      return () => snapshots.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },
    onError: (error, _i, rollback) => {
      rollback?.();
      toastMutationError("Não foi possível criar o hábito", error);
    },
    onSettled: () => invalidateHabits(queryClient),
  });
}

export function useUpdateHabit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: UpdateHabitInput }) =>
      repositories.habits.update(id, patch),
    onMutate: async ({ id, patch }) => {
      await queryClient.cancelQueries({ queryKey: [HABITS] });
      const snapshots = queryClient.getQueriesData<Habit[]>({ queryKey: [HABITS] });
      for (const [key] of snapshots) {
        queryClient.setQueryData<Habit[]>(key, (habits) =>
          habits?.map((h) => {
            if (h.id !== id) return h;
            const next: Habit = { ...h, ...Object.fromEntries(
              Object.entries(patch).filter(([, v]) => v !== null && v !== undefined)
            ), updatedAt: nowIso() };
            if (patch.description === null) delete next.description;
            if (patch.archivedAt !== undefined) next.archivedAt = patch.archivedAt;
            return next;
          })
        );
      }
      return () => snapshots.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },
    onError: (error, _v, rollback) => {
      rollback?.();
      toastMutationError("Não foi possível atualizar o hábito", error);
    },
    onSettled: () => invalidateHabits(queryClient),
  });
}

export function useDeleteHabit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repositories.habits.remove(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: [HABITS] });
      const snapshots = queryClient.getQueriesData<Habit[]>({ queryKey: [HABITS] });
      for (const [key] of snapshots) {
        queryClient.setQueryData<Habit[]>(key, (habits) => habits?.filter((h) => h.id !== id));
      }
      return () => snapshots.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },
    onError: (error, _id, rollback) => {
      rollback?.();
      toastMutationError("Não foi possível excluir o hábito", error);
    },
    onSettled: () => invalidateHabits(queryClient),
  });
}

export function useToggleHabitCheckin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      habit,
      date,
      checkin,
    }: {
      habit: Habit;
      date: string;
      checkin?: HabitCheckin;
    }) => {
      const done = isCheckinComplete(habit, checkin);
      if (done) {
        // Com nota, desmarca sem apagar o registro do dia (a nota fica).
        if (checkin?.notes) {
          return repositories.habitCheckins.upsert({
            habitId: habit.id,
            date,
            completed: false,
            currentValue: habit.type === "numeric" ? 0 : undefined,
          });
        }
        return repositories.habitCheckins.upsert({
          habitId: habit.id,
          date,
          clear: true,
        });
      }
      if (habit.type === "numeric") {
        return repositories.habitCheckins.upsert({
          habitId: habit.id,
          date,
          completed: true,
          currentValue: habit.targetValue ?? checkin?.currentValue ?? 0,
        });
      }
      return repositories.habitCheckins.upsert({
        habitId: habit.id,
        date,
        completed: true,
      });
    },
    onMutate: async ({ habit, date, checkin }) => {
      const done = isCheckinComplete(habit, checkin);
      return patchRangedLists<HabitCheckin>(queryClient, HABIT_CHECKINS, (items, range) => {
        if (range && !isInRange(date, range)) return items;
        if (done) {
          const without = items.filter((c) => !(c.habitId === habit.id && c.date === date));
          if (!checkin?.notes) return without;
          const kept: HabitCheckin = { ...checkin, completed: false };
          if (habit.type === "numeric") kept.currentValue = 0;
          return [kept, ...without];
        }
        const optimistic: HabitCheckin = {
          id: checkin?.id ?? `temp-${createId()}`,
          habitId: habit.id,
          date,
          completed: true,
          currentValue:
            habit.type === "numeric"
              ? (habit.targetValue ?? checkin?.currentValue ?? 0)
              : checkin?.currentValue,
          createdAt: checkin?.createdAt ?? nowIso(),
          ...(checkin?.notes ? { notes: checkin.notes } : {}),
        };
        if (optimistic.currentValue === undefined) delete optimistic.currentValue;
        const without = items.filter((c) => !(c.habitId === habit.id && c.date === date));
        return [optimistic, ...without];
      });
    },
    onError: (error, _v, rollback) => {
      rollback?.();
      toastMutationError("Não foi possível atualizar o check-in", error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: [HABIT_CHECKINS] }),
  });
}

export function useUpdateHabitValue() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      habit,
      date,
      delta,
      checkin,
    }: {
      habit: Habit;
      date: string;
      delta: number;
      checkin?: HabitCheckin;
    }) => {
      const current = checkin?.currentValue ?? 0;
      const next = Math.max(0, current + delta);
      const target = habit.targetValue ?? 0;
      if (next <= 0 && !checkin?.completed && !checkin?.notes) {
        return repositories.habitCheckins.upsert({
          habitId: habit.id,
          date,
          clear: true,
        });
      }
      return repositories.habitCheckins.upsert({
        habitId: habit.id,
        date,
        currentValue: next,
        completed: target > 0 ? next >= target : false,
      });
    },
    onMutate: async ({ habit, date, delta, checkin }) => {
      const current = checkin?.currentValue ?? 0;
      const nextValue = Math.max(0, current + delta);
      const target = habit.targetValue ?? 0;

      return patchRangedLists<HabitCheckin>(queryClient, HABIT_CHECKINS, (items, range) => {
        if (range && !isInRange(date, range)) return items;
        if (nextValue <= 0 && !checkin?.completed && !checkin?.notes) {
          return items.filter((c) => !(c.habitId === habit.id && c.date === date));
        }
        const optimistic: HabitCheckin = {
          id: checkin?.id ?? `temp-${createId()}`,
          habitId: habit.id,
          date,
          completed: target > 0 ? nextValue >= target : false,
          currentValue: nextValue,
          createdAt: checkin?.createdAt ?? nowIso(),
          ...(checkin?.notes ? { notes: checkin.notes } : {}),
        };
        const without = items.filter((c) => !(c.habitId === habit.id && c.date === date));
        return [optimistic, ...without];
      });
    },
    onError: (error, _v, rollback) => {
      rollback?.();
      toastMutationError("Não foi possível atualizar o valor do hábito", error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: [HABIT_CHECKINS] }),
  });
}

/** Grava (ou apaga, com texto vazio) a nota do dia, sem mexer no check-in em si. */
export function useSaveHabitNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      habitId,
      date,
      notes,
      checkin,
    }: {
      habitId: string;
      date: string;
      notes: string;
      checkin?: HabitCheckin;
    }) => {
      const text = notes.trim();
      // Apagou a nota de um dia sem check-in: não deixa um registro vazio para trás.
      if (!text && checkin && !checkin.completed && !checkin.currentValue) {
        return repositories.habitCheckins.upsert({ habitId, date, clear: true });
      }
      return repositories.habitCheckins.upsert({ habitId, date, notes: text || null });
    },
    onMutate: async ({ habitId, date, notes }) => {
      const text = notes.trim();
      return patchRangedLists<HabitCheckin>(queryClient, HABIT_CHECKINS, (items, range) => {
        if (range && !isInRange(date, range)) return items;
        const current = items.find((c) => c.habitId === habitId && c.date === date);
        if (!text && current && !current.completed && !current.currentValue) {
          return items.filter((c) => c !== current);
        }
        const existing = items.find((c) => c.habitId === habitId && c.date === date);
        const next: HabitCheckin = existing
          ? { ...existing }
          : { id: `temp-${createId()}`, habitId, date, completed: false, createdAt: nowIso() };
        if (text) next.notes = text;
        else delete next.notes;
        const without = items.filter((c) => !(c.habitId === habitId && c.date === date));
        return [next, ...without];
      });
    },
    onError: (error, _v, rollback) => {
      rollback?.();
      toastMutationError("Não foi possível salvar a nota", error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: [HABIT_CHECKINS] }),
  });
}
