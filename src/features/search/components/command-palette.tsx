"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useTheme } from "next-themes";
import { AnimatePresence, motion } from "motion/react";
import {
  CheckSquare,
  CornerDownLeft,
  Flame,
  House,
  type LucideIcon,
  Moon,
  Plus,
  Rocket,
  Search,
  Settings,
  Wallet,
} from "lucide-react";
import { tasksQuery, taskCategoriesQuery } from "@/features/tasks/hooks/use-tasks";
import { transactionsQuery, financeCategoriesQuery } from "@/features/finance/hooks/use-finance";
import { habitsQuery } from "@/features/habits/hooks/use-habits";
import { useTaskDialogs } from "@/features/tasks/components/task-dialogs";
import { formatBRL } from "@/features/finance/domain/money";
import { formatShortDate } from "@/shared/lib/date-utils";
import { cn } from "@/shared/lib/utils";
import { normalizeSearch, searchItems, type Searchable } from "../domain/search";

interface PaletteItem extends Searchable {
  id: string;
  group: "Ações" | "Tarefas" | "Lançamentos" | "Hábitos";
  icon: LucideIcon | string;
  hint?: string;
  run: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

/** Busca global e atalhos (Ctrl/Cmd+K): tarefas, lançamentos, hábitos e ações rápidas. */
export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>{isOpen && <PaletteBody onClose={onClose} />}</AnimatePresence>,
    document.body
  );
}

function PaletteBody({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const { openAddTask, openTask } = useTaskDialogs();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  // Carrega só com a paleta aberta; o cache do React Query evita buscar de novo.
  const { data: tasks = [] } = useQuery(tasksQuery());
  const { data: taskCategories = [] } = useQuery(taskCategoriesQuery());
  const { data: transactions = [] } = useQuery(transactionsQuery());
  const { data: financeCategories = [] } = useQuery(financeCategoriesQuery());
  const { data: habits = [] } = useQuery(habitsQuery());

  const go = (href: string) => () => router.push(href);

  const actions: PaletteItem[] = useMemo(
    () => [
      { id: "a-task", group: "Ações", icon: Plus, title: "Nova tarefa", extra: ["adicionar criar"], run: () => openAddTask() },
      { id: "a-home", group: "Ações", icon: House, title: "Ir para o início", extra: ["hub home"], run: go("/") },
      { id: "a-tasks", group: "Ações", icon: CheckSquare, title: "Ir para tarefas", extra: ["calendario semana"], run: go("/tasks") },
      { id: "a-finance", group: "Ações", icon: Wallet, title: "Ir para finanças", extra: ["dinheiro gastos extrato"], run: go("/finance") },
      { id: "a-habits", group: "Ações", icon: Flame, title: "Ir para hábitos", extra: ["rotina check-in"], run: go("/habits") },
      { id: "a-journey", group: "Ações", icon: Rocket, title: "Ir para a Jornada", extra: ["nivel xp missao conquistas classe"], run: go("/journey") },
      { id: "a-settings", group: "Ações", icon: Settings, title: "Configurações", extra: ["perfil backup conta"], run: go("/settings") },
      {
        id: "a-theme",
        group: "Ações",
        icon: Moon,
        title: resolvedTheme === "dark" ? "Usar tema claro" : "Usar tema escuro",
        extra: ["tema modo aparencia"],
        run: () => setTheme(resolvedTheme === "dark" ? "light" : "dark"),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [resolvedTheme]
  );

  const results = useMemo(() => {
    if (!normalizeSearch(query)) return actions;
    const taskCat = new Map(taskCategories.map((c) => [c.id, c.name]));
    const finCat = new Map(financeCategories.map((c) => [c.id, c.name]));

    const taskItems: PaletteItem[] = tasks.map((t) => ({
      id: `t-${t.id}`,
      group: "Tarefas",
      icon: CheckSquare,
      title: t.title,
      extra: [t.description, t.categoryId ? taskCat.get(t.categoryId) : undefined],
      hint: `${t.completedAt ? "✓ " : ""}${formatShortDate(t.date)}`,
      run: () => openTask(t.id),
    }));
    const txItems: PaletteItem[] = [...transactions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((tx) => ({
        id: `f-${tx.id}`,
        group: "Lançamentos",
        icon: Wallet,
        title: tx.description,
        extra: [tx.notes, tx.categoryId ? finCat.get(tx.categoryId) : undefined, tx.institution],
        hint: `${tx.type === "expense" ? "−" : "+"}${formatBRL(tx.amountCents)} · ${formatShortDate(tx.date)}`,
        run: go(`/finance?month=${tx.date.slice(0, 7)}`),
      }));
    const habitItems: PaletteItem[] = habits.map((h) => ({
      id: `h-${h.id}`,
      group: "Hábitos",
      icon: h.icon,
      title: h.name,
      extra: [h.description],
      run: go("/habits"),
    }));

    return [
      ...searchItems(query, actions, 3),
      ...searchItems(query, taskItems, 6),
      ...searchItems(query, txItems, 6),
      ...searchItems(query, habitItems, 4),
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, actions, tasks, transactions, habits, taskCategories, financeCategories]);

  const activeIndex = Math.min(active, Math.max(results.length - 1, 0));

  const choose = (item: PaletteItem | undefined) => {
    if (!item) return;
    onClose();
    item.run();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((activeIndex + 1) % Math.max(results.length, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((activeIndex - 1 + results.length) % Math.max(results.length, 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(results[activeIndex]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  let lastGroup: string | null = null;

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center p-4 pt-[12vh]">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm dark:bg-black/70"
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Buscar no Orbit"
        initial={{ opacity: 0, scale: 0.97, y: -8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: -8 }}
        transition={{ duration: 0.15 }}
        className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-[#100e1e]"
      >
        <div className="flex items-center gap-3 border-b border-zinc-200 px-4 dark:border-zinc-800">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Buscar tarefas, lançamentos, hábitos ou ações…"
            aria-label="Buscar"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-palette-list"
            aria-activedescendant={results[activeIndex] ? `cp-${results[activeIndex].id}` : undefined}
            className="h-14 w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100"
          />
          <kbd className="hidden rounded-md border border-zinc-200 px-1.5 py-0.5 text-[10px] font-mono text-zinc-400 sm:block dark:border-zinc-700">
            Esc
          </kbd>
        </div>

        <ul id="command-palette-list" role="listbox" className="max-h-[55vh] overflow-y-auto p-2">
          {results.length === 0 && (
            <li className="px-3 py-8 text-center text-sm text-zinc-500">Nada encontrado para “{query}”.</li>
          )}
          {results.map((item, i) => {
            const header = item.group !== lastGroup ? item.group : null;
            lastGroup = item.group;
            const Icon = item.icon;
            return (
              <li key={item.id} role="presentation">
                {header && (
                  <p className="px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 first:pt-1">
                    {header}
                  </p>
                )}
                <button
                  type="button"
                  id={`cp-${item.id}`}
                  role="option"
                  aria-selected={i === activeIndex}
                  onMouseMove={() => setActive(i)}
                  onClick={() => choose(item)}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm",
                    i === activeIndex
                      ? "bg-brand/10 text-zinc-900 dark:bg-brand/20 dark:text-white"
                      : "text-zinc-700 dark:text-zinc-300"
                  )}
                >
                  {typeof Icon === "string" ? (
                    <span className="w-4 text-center text-sm leading-none">{Icon}</span>
                  ) : (
                    <Icon className="h-4 w-4 shrink-0 text-zinc-400" />
                  )}
                  <span className="min-w-0 flex-1 truncate">{item.title}</span>
                  {item.hint && <span className="shrink-0 text-[11px] font-mono text-zinc-400">{item.hint}</span>}
                  {i === activeIndex && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-zinc-400" />}
                </button>
              </li>
            );
          })}
        </ul>
      </motion.div>
    </div>
  );
}
