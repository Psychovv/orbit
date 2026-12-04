"use client";

import {
  keepPreviousData,
  type QueryClient,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { repositories } from "@/config/data-source";
import { formatShortDate, isInRange, todayKey, type DateRange } from "@/shared/lib/date-utils";
import { createId, nowIso } from "@/shared/lib/id";
import { patchRangedLists, rangedListKey } from "@/shared/lib/query-cache";
import { toast, toastMutationError } from "@/shared/ui/toast";
import type {
  CreateTaskCategoryInput,
  CreateTaskInput,
  Task,
  TaskCategory,
  UpdateTaskCategoryInput,
  UpdateTaskInput,
} from "../domain/task.schema";
import { pausedFocusPatch } from "../domain/focus";
import { nextOccurrenceInput } from "../domain/repeat";
import { isCompleted } from "../domain/task.selectors";

const TASKS = "tasks";
const TASK_CATEGORIES = "task-categories";

export const tasksQuery = (range?: DateRange) =>
  queryOptions({
    queryKey: rangedListKey(TASKS, range),
    queryFn: () => repositories.tasks.list(range),
  });

export const taskCategoriesQuery = () =>
  queryOptions({
    queryKey: [TASK_CATEGORIES],
    queryFn: () => repositories.taskCategories.list(),
  });

export function useTasks(range?: DateRange) {
  return useQuery({ ...tasksQuery(range), placeholderData: keepPreviousData });
}

export function useTaskCategories() {
  return useQuery(taskCategoriesQuery());
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTaskInput) => repositories.tasks.create(input),
    onMutate: (input) => {
      const now = nowIso();
      const optimistic: Task = {
        ...input,
        id: `temp-${createId()}`,
        completedAt: null,
        focusSeconds: 0,
        focusStartedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      return patchRangedLists<Task>(queryClient, TASKS, (tasks, range) =>
        !range || isInRange(input.date, range) ? [optimistic, ...tasks] : tasks
      );
    },
    onError: (error, _input, rollback) => {
      rollback?.();
      toastMutationError("Não foi possível criar a tarefa", error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: [TASKS] }),
  });
}

/**
 * Cria a próxima ocorrência de uma tarefa repetida que acabou de ser concluída.
 * A concluída deixa de repetir: desmarcar e concluir de novo não cria outra cópia.
 */
async function createNextOccurrence(queryClient: QueryClient, completed: Task) {
  const input = nextOccurrenceInput(completed, todayKey());
  if (!input || !completed.repeat) return;
  const repeat = completed.repeat;
  try {
    const next = await repositories.tasks.create(input);
    await repositories.tasks.update(completed.id, { repeat: null });
    toast({
      message: `Próxima em ${formatShortDate(next.date)}`,
      description: completed.title,
      action: {
        label: "Desfazer",
        onClick: () =>
          void Promise.all([
            repositories.tasks.remove(next.id),
            repositories.tasks.update(completed.id, { repeat }),
          ])
            .catch((error) => toastMutationError("Não foi possível desfazer", error))
            .finally(() => queryClient.invalidateQueries({ queryKey: [TASKS] })),
      },
    });
  } catch (error) {
    toastMutationError("Não foi possível criar a próxima ocorrência", error);
  } finally {
    await queryClient.invalidateQueries({ queryKey: [TASKS] });
  }
}

export function useUpdateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: UpdateTaskInput }) =>
      repositories.tasks.update(id, patch),
    onMutate: ({ id, patch }) =>
      patchRangedLists<Task>(queryClient, TASKS, (tasks) =>
        tasks.map((t) => {
          if (t.id !== id) return t;
          const { description, time, repeat, checklist, ...rest } = patch;
          const next: Task = { ...t, ...rest };
          if (description === null) delete next.description;
          else if (description !== undefined) next.description = description;
          if (time === null) delete next.time;
          else if (time !== undefined) next.time = time;
          if (repeat === null) delete next.repeat;
          else if (repeat !== undefined) next.repeat = repeat;
          if (checklist === null || checklist?.length === 0) delete next.checklist;
          else if (checklist !== undefined) next.checklist = checklist;
          return next;
        })
      ),
    onSuccess: (updated, { patch }) => {
      if (patch.completedAt && updated.repeat) void createNextOccurrence(queryClient, updated);
    },
    onError: (error, _vars, rollback) => {
      rollback?.();
      toastMutationError("Não foi possível atualizar a tarefa", error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: [TASKS] }),
  });
}

export function useToggleTaskCompletion() {
  const update = useUpdateTask();
  return (task: Task) => {
    const completing = !isCompleted(task);
    update.mutate({
      id: task.id,
      patch: {
        completedAt: completing ? nowIso() : null,
        ...(completing && task.focusStartedAt ? pausedFocusPatch(task) : {}),
      },
    });
  };
}

export function useDeleteTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repositories.tasks.remove(id),
    onMutate: (id) =>
      patchRangedLists<Task>(queryClient, TASKS, (tasks) => tasks.filter((t) => t.id !== id)),
    onError: (error, _id, rollback) => {
      rollback?.();
      toastMutationError("Não foi possível excluir a tarefa", error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: [TASKS] }),
  });
}

export function useRestoreTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (task: Task) => repositories.tasks.restore(task),
    onMutate: (task) =>
      patchRangedLists<Task>(queryClient, TASKS, (tasks, range) =>
        !range || isInRange(task.date, range) ? [task, ...tasks.filter((t) => t.id !== task.id)] : tasks
      ),
    onError: (error, _task, rollback) => {
      rollback?.();
      toastMutationError("Não foi possível restaurar a tarefa", error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: [TASKS] }),
  });
}

/** Exclui a tarefa e mostra um toast com "Desfazer". */
export function useDeleteTaskWithUndo() {
  const deleteTask = useDeleteTask();
  const restoreTask = useRestoreTask();
  return (task: Task) =>
    deleteTask.mutate(task.id, {
      onSuccess: () =>
        toast({
          message: "Tarefa excluída",
          description: task.title,
          action: { label: "Desfazer", onClick: () => restoreTask.mutate(task) },
        }),
    });
}

/** Reagenda a tarefa para outro dia, com "Desfazer". */
export function useMoveTask() {
  const update = useUpdateTask();
  return (task: Task, date: string) => {
    if (task.date === date) return;
    update.mutate(
      { id: task.id, patch: { date } },
      {
        onSuccess: () =>
          toast({
            message: `Movida para ${formatShortDate(date)}`,
            description: task.title,
            action: {
              label: "Desfazer",
              onClick: () => update.mutate({ id: task.id, patch: { date: task.date } }),
            },
          }),
      }
    );
  };
}

export interface TaskMove {
  task: Task;
  date: string;
}

/** Muda a data de várias tarefas de uma vez, com atualização otimista. */
export function useRescheduleTasks() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (moves: TaskMove[]) => {
      const results = await Promise.allSettled(
        moves.map(({ task, date }) => repositories.tasks.update(task.id, { date }))
      );
      const failure = results.find((r): r is PromiseRejectedResult => r.status === "rejected");
      if (failure) throw failure.reason;
    },
    onMutate: (moves) =>
      patchRangedLists<Task>(queryClient, TASKS, (tasks, range) => {
        const movedIds = new Set(moves.map((m) => m.task.id));
        const moved = moves
          .filter((m) => !range || isInRange(m.date, range))
          .map((m) => ({ ...m.task, date: m.date }));
        return [...moved, ...tasks.filter((t) => !movedIds.has(t.id))];
      }),
    onError: (error, _moves, rollback) => {
      rollback?.();
      toastMutationError("Não foi possível remarcar as tarefas", error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: [TASKS] }),
  });
}

/** Traz tarefas (normalmente as atrasadas) para hoje, com "Desfazer" que devolve cada uma à data original. */
export function useBringTasksToToday() {
  const reschedule = useRescheduleTasks();
  const bring = (tasks: Task[]) => {
    if (tasks.length === 0) return;
    const today = todayKey();
    reschedule.mutate(
      tasks.map((task) => ({ task, date: today })),
      {
        onSuccess: () =>
          toast({
            tone: "success",
            message:
              tasks.length === 1 ? "1 tarefa trazida para hoje" : `${tasks.length} tarefas trazidas para hoje`,
            action: {
              label: "Desfazer",
              onClick: () => reschedule.mutate(tasks.map((task) => ({ task: { ...task, date: today }, date: task.date }))),
            },
          }),
      }
    );
  };
  return { bring, isPending: reschedule.isPending };
}

export function useCreateTaskCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTaskCategoryInput) => repositories.taskCategories.create(input),
    onSettled: () => queryClient.invalidateQueries({ queryKey: [TASK_CATEGORIES] }),
  });
}

export function useUpdateTaskCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: UpdateTaskCategoryInput }) =>
      repositories.taskCategories.update(id, patch),
    onMutate: async ({ id, patch }) => {
      await queryClient.cancelQueries({ queryKey: [TASK_CATEGORIES] });
      const previous = queryClient.getQueryData<TaskCategory[]>([TASK_CATEGORIES]);
      queryClient.setQueryData<TaskCategory[]>([TASK_CATEGORIES], (categories) =>
        categories?.map((c) => (c.id === id ? { ...c, ...patch } : c))
      );
      return () => queryClient.setQueryData([TASK_CATEGORIES], previous);
    },
    onError: (error, _vars, rollback) => {
      rollback?.();
      toastMutationError("Não foi possível atualizar a categoria", error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: [TASK_CATEGORIES] }),
  });
}

export function useDeleteTaskCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repositories.taskCategories.remove(id),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: [TASK_CATEGORIES] }),
        queryClient.invalidateQueries({ queryKey: [TASKS] }),
      ]),
  });
}
