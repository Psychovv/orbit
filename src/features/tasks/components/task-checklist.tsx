"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, ListChecks, Plus, X } from "lucide-react";
import type { ChecklistItem } from "../domain/task.schema";
import {
  addChecklistItem,
  checklistProgress,
  moveChecklistItem,
  removeChecklistItem,
  renameChecklistItem,
  toggleChecklistItem,
} from "../domain/checklist";
import { cn } from "@/shared/lib/utils";

const MAX_ITEMS = 50;

interface TaskChecklistProps {
  items: ChecklistItem[] | undefined;
  onChange: (items: ChecklistItem[]) => void;
}

/** Espera entre a última mudança e o envio: várias mudanças seguidas viram uma gravação só. */
const SAVE_DELAY_MS = 400;

/**
 * Subtarefas no detalhe da tarefa: marcar, adicionar (Enter), renomear, reordenar e remover.
 *
 * A lista vive em estado local enquanto o diálogo está aberto e vai para o servidor agrupada.
 * Gravar a cada clique mandava listas inteiras em paralelo, e uma lista antiga podia chegar por
 * último e apagar o item recém-adicionado.
 */
export function TaskChecklist({ items: initialItems = [], onChange }: TaskChecklistProps) {
  const [items, setItems] = useState(initialItems);
  const [draft, setDraft] = useState("");
  const pending = useRef<ChecklistItem[] | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  const flush = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (pending.current) onChangeRef.current(pending.current);
    pending.current = null;
  };

  // Fechou o diálogo antes do envio: grava na hora.
  useEffect(() => flush, []);

  const update = (next: ChecklistItem[]) => {
    setItems(next);
    pending.current = next;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY_MS);
  };
  const progress = checklistProgress(items);
  const percent = progress ? Math.round((progress.done / progress.total) * 100) : 0;

  const add = () => {
    if (!draft.trim() || items.length >= MAX_ITEMS) return;
    update(addChecklistItem(items, draft));
    setDraft("");
  };

  return (
    <section aria-label="Checklist" className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          <ListChecks className="h-4 w-4" />
          Checklist
        </h3>
        {progress && (
          <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
            {progress.done}/{progress.total}
          </span>
        )}
      </div>

      {progress && (
        <div className="h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
          <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${percent}%` }} />
        </div>
      )}

      <ul className="space-y-1">
        {items.map((item, index) => (
          <li key={item.id} className="group flex items-center gap-2 rounded-lg px-1 py-1 hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
            <button
              type="button"
              role="checkbox"
              aria-checked={item.done}
              aria-label={item.text}
              onClick={() => update(toggleChecklistItem(items, item.id))}
              className={cn(
                "flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors",
                item.done ? "border-brand bg-brand text-white" : "border-zinc-300 hover:border-brand dark:border-zinc-600"
              )}
            >
              {item.done && <Check className="h-3 w-3 stroke-[3]" />}
            </button>
            <input
              defaultValue={item.text}
              aria-label="Texto do item"
              maxLength={200}
              onBlur={(e) => {
                if (e.target.value.trim() !== item.text) update(renameChecklistItem(items, item.id, e.target.value));
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
              className={cn(
                "min-w-0 flex-1 bg-transparent text-sm focus:outline-none",
                item.done ? "text-zinc-400 line-through" : "text-zinc-800 dark:text-zinc-100"
              )}
            />
            <div className="flex shrink-0 items-center opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
              <button
                type="button"
                aria-label="Mover para cima"
                disabled={index === 0}
                onClick={() => update(moveChecklistItem(items, item.id, -1))}
                className="cursor-pointer rounded p-1 text-zinc-400 hover:text-zinc-700 disabled:opacity-30 dark:hover:text-zinc-200"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Mover para baixo"
                disabled={index === items.length - 1}
                onClick={() => update(moveChecklistItem(items, item.id, 1))}
                className="cursor-pointer rounded p-1 text-zinc-400 hover:text-zinc-700 disabled:opacity-30 dark:hover:text-zinc-200"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label={`Remover ${item.text}`}
                onClick={() => update(removeChecklistItem(items, item.id))}
                className="cursor-pointer rounded p-1 text-zinc-400 hover:text-rose-500"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </li>
        ))}
      </ul>

      {items.length < MAX_ITEMS && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
          className="flex items-center gap-2"
        >
          <Plus className="ml-1 h-4 w-4 shrink-0 text-zinc-400" />
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={200}
            placeholder="Adicionar item"
            aria-label="Novo item do checklist"
            className="h-9 min-w-0 flex-1 bg-transparent text-sm text-zinc-800 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100"
          />
        </form>
      )}
    </section>
  );
}
