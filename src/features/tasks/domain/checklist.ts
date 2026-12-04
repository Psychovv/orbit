import { createId } from "@/shared/lib/id";
import type { ChecklistItem } from "./task.schema";

export interface ChecklistProgress {
  done: number;
  total: number;
}

/** `null` sem checklist, para a UI não mostrar "0/0". */
export function checklistProgress(items: ChecklistItem[] | undefined): ChecklistProgress | null {
  if (!items?.length) return null;
  return { done: items.filter((i) => i.done).length, total: items.length };
}

export function addChecklistItem(items: ChecklistItem[] | undefined, text: string): ChecklistItem[] {
  const clean = text.trim().slice(0, 200);
  if (!clean) return items ?? [];
  return [...(items ?? []), { id: createId(), text: clean, done: false }];
}

export function toggleChecklistItem(items: ChecklistItem[], id: string): ChecklistItem[] {
  return items.map((i) => (i.id === id ? { ...i, done: !i.done } : i));
}

export function removeChecklistItem(items: ChecklistItem[], id: string): ChecklistItem[] {
  return items.filter((i) => i.id !== id);
}

export function renameChecklistItem(items: ChecklistItem[], id: string, text: string): ChecklistItem[] {
  const clean = text.trim().slice(0, 200);
  if (!clean) return removeChecklistItem(items, id);
  return items.map((i) => (i.id === id ? { ...i, text: clean } : i));
}

/** Move o item uma posição para cima (-1) ou para baixo (+1). */
export function moveChecklistItem(items: ChecklistItem[], id: string, direction: -1 | 1): ChecklistItem[] {
  const from = items.findIndex((i) => i.id === id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= items.length) return items;
  const next = [...items];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

/** Para a próxima ocorrência de uma tarefa que repete: mesmos itens, todos desmarcados e com ids novos. */
export function resetChecklist(items: ChecklistItem[] | undefined): ChecklistItem[] | undefined {
  if (!items?.length) return undefined;
  return items.map((i) => ({ id: createId(), text: i.text, done: false }));
}
