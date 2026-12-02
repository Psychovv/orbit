import type { Task } from "./task.schema";

export const ALL_CATEGORIES = "all";

export function isCompleted(task: Pick<Task, "completedAt">): boolean {
  return task.completedAt !== null;
}

export function countCompleted(tasks: Task[]): number {
  return tasks.reduce((acc, task) => acc + (isCompleted(task) ? 1 : 0), 0);
}

export function filterByCategory(tasks: Task[], categoryId: string): Task[] {
  if (categoryId === ALL_CATEGORIES) return tasks;
  return tasks.filter((task) => task.categoryId === categoryId);
}

/** Filtra por título ou descrição (case-insensitive). Termo vazio mantém tudo. */
export function filterByQuery(tasks: Task[], query: string): Task[] {
  const term = query.trim().toLowerCase();
  if (!term) return tasks;
  return tasks.filter((task) => {
    if (task.title.toLowerCase().includes(term)) return true;
    return (task.description ?? "").toLowerCase().includes(term);
  });
}

export function groupByDate(tasks: Task[]): Map<string, Task[]> {
  const map = new Map<string, Task[]>();
  for (const task of tasks) {
    const list = map.get(task.date);
    if (list) list.push(task);
    else map.set(task.date, [task]);
  }
  return map;
}

export function countByCategory(tasks: Task[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const task of tasks) {
    if (task.categoryId) map.set(task.categoryId, (map.get(task.categoryId) ?? 0) + 1);
  }
  return map;
}

export function tasksOnDate(tasks: Task[], dateKey: string, includeCompleted = true): Task[] {
  return tasks.filter((task) => task.date === dateKey && (includeCompleted || !isCompleted(task)));
}

/** Quantos dias para trás o app procura tarefas atrasadas. */
export const OVERDUE_LOOKBACK_DAYS = 60;

/** Pendentes com data anterior a `today` (chaves `YYYY-MM-DD`), da mais antiga para a mais recente. */
export function pendingOverdue(tasks: Task[], today: string): Task[] {
  return tasks
    .filter((task) => task.date < today && !isCompleted(task))
    .sort((a, b) => a.date.localeCompare(b.date));
}
