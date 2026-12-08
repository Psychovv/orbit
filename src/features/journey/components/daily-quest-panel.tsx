"use client";

import React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { CalendarArrowDown, Check, Swords, TriangleAlert } from "lucide-react";
import { useToggleHabitCheckin } from "@/features/habits/hooks/use-habits";
import { useBringTasksToToday, useToggleTaskCompletion } from "@/features/tasks/hooks/use-tasks";
import { formatLongDate } from "@/shared/lib/date-utils";
import { cn } from "@/shared/lib/utils";
import type { DailyQuest, QuestObjective } from "../domain/journey";

/** Missão diária no estilo "janela do Sistema": objetivos de hoje, marcáveis aqui mesmo. */
export function DailyQuestPanel({ quest }: { quest: DailyQuest }) {
  const toggleTask = useToggleTaskCompletion();
  const toggleHabit = useToggleHabitCheckin();
  const { bring, isPending } = useBringTasksToToday();
  const total = quest.objectives.length;
  const percent = total > 0 ? Math.round((quest.doneCount / total) * 100) : 0;
  const { dayName, date } = formatLongDate(quest.date);

  const toggle = (objective: QuestObjective) => {
    if (objective.task) toggleTask(objective.task);
    else if (objective.habit) toggleHabit.mutate({ habit: objective.habit, date: quest.date, checkin: objective.checkin });
  };

  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-3xl border bg-white/80 p-5 shadow-sm backdrop-blur-xl transition-colors dark:bg-[#100e1e]/80 sm:p-6",
        quest.completed ? "border-amber-400/60 dark:border-amber-400/40" : "border-zinc-200/70 dark:border-zinc-800/70"
      )}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand/50 to-transparent" />
      {quest.completed && <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber-400/20 blur-3xl" />}

      <header className="relative flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand/10 text-brand dark:text-brand-soft">
            <Swords className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-[11px] font-bold uppercase tracking-[0.25em] text-brand dark:text-brand-soft">Missão diária</h2>
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {dayName}, {date}
            </p>
          </div>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-xs font-bold",
            quest.completed
              ? "bg-amber-400/15 text-amber-600 dark:text-amber-300"
              : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
          )}
        >
          {quest.completed ? <Check className="h-3.5 w-3.5" /> : null}+{quest.rewardXp} XP
        </span>
      </header>

      {total > 0 && (
        <div className="relative mt-5">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-zinc-500 dark:text-zinc-400">
              {quest.doneCount} de {total} objetivos
            </span>
            <span className="font-mono font-bold text-zinc-700 dark:text-zinc-200">{percent}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800/80">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-brand to-amber-400"
              initial={false}
              animate={{ width: `${percent}%` }}
              transition={{ type: "spring", stiffness: 120, damping: 20 }}
            />
          </div>
        </div>
      )}

      <AnimatePresence initial={false}>
        {quest.penalty.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="relative overflow-hidden"
          >
            <div className="mt-4 rounded-2xl border border-red-300/70 bg-red-50/80 p-4 dark:border-red-500/30 dark:bg-red-500/10">
              <div className="flex items-start gap-3">
                <TriangleAlert className="mt-0.5 h-4.5 w-4.5 shrink-0 text-red-500" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-red-700 dark:text-red-300">Penalidade: pendências de ontem</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-red-700/80 dark:text-red-300/80">
                    O bônus de hoje fica bloqueado até você concluir ou trazer para hoje o que ficou para trás.
                  </p>
                  <ul className="mt-2 space-y-0.5 text-xs text-red-800 dark:text-red-200">
                    {quest.penalty.slice(0, 3).map((task) => (
                      <li key={task.id} className="truncate">
                        • {task.title}
                      </li>
                    ))}
                    {quest.penalty.length > 3 && <li>+{quest.penalty.length - 3} outras</li>}
                  </ul>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => bring(quest.penalty)}
                    className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-red-500 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-red-600 disabled:opacity-60"
                  >
                    <CalendarArrowDown className="h-3.5 w-3.5" />
                    Trazer para hoje
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {total === 0 ? (
        <div className="relative mt-5 rounded-2xl border border-dashed border-zinc-300 p-5 text-center dark:border-zinc-700">
          <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">Nenhuma missão para hoje</p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            A missão é formada pelas <Link href="/tasks" className="font-semibold text-brand underline-offset-2 hover:underline">tarefas</Link> de hoje e
            pelos <Link href="/habits" className="font-semibold text-brand underline-offset-2 hover:underline">hábitos</Link> agendados.
          </p>
        </div>
      ) : (
        <ul className="relative mt-4 space-y-1.5">
          {quest.objectives.map((objective) => (
            <li key={objective.id}>
              <ObjectiveRow objective={objective} onToggle={() => toggle(objective)} />
            </li>
          ))}
        </ul>
      )}

      <AnimatePresence>
        {quest.completed && (
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="relative mt-4 rounded-2xl bg-gradient-to-r from-amber-400/15 via-brand/10 to-amber-400/15 px-4 py-3 text-center text-sm font-bold text-amber-700 dark:text-amber-200"
          >
            Missão cumprida. +{quest.rewardXp} XP garantidos hoje.
          </motion.p>
        )}
      </AnimatePresence>
    </section>
  );
}

function ObjectiveRow({ objective, onToggle }: { objective: QuestObjective; onToggle: () => void }) {
  const habit = objective.habit;
  const numeric = habit?.type === "numeric";
  const detail = objective.task
    ? objective.task.time ?? null
    : numeric
      ? `${objective.checkin?.currentValue ?? 0}/${habit?.targetValue ?? 0} ${habit?.unit ?? ""}`.trim()
      : null;

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={objective.done}
      aria-label={objective.label}
      onClick={onToggle}
      className={cn(
        "group flex w-full cursor-pointer items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition-all",
        objective.done
          ? "border-transparent bg-zinc-100/70 dark:bg-zinc-800/40"
          : "border-zinc-200/80 bg-white/60 hover:border-brand/40 hover:bg-brand/5 dark:border-zinc-800/80 dark:bg-zinc-900/30"
      )}
    >
      <span
        className={cn(
          "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors",
          objective.done ? "border-brand bg-brand text-white" : "border-zinc-300 group-hover:border-brand dark:border-zinc-600"
        )}
      >
        <AnimatePresence>
          {objective.done && (
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 500, damping: 25 }}>
              <Check className="h-3.5 w-3.5" strokeWidth={3} />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      {habit && <span className="text-base leading-none">{habit.icon}</span>}
      <span
        className={cn(
          "min-w-0 flex-1 truncate text-sm font-medium",
          objective.done ? "text-zinc-400 line-through dark:text-zinc-500" : "text-zinc-800 dark:text-zinc-100"
        )}
      >
        {objective.label}
      </span>
      {detail && <span className="shrink-0 font-mono text-[11px] text-zinc-400 dark:text-zinc-500">{detail}</span>}
      <span className="shrink-0 rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
        {objective.kind === "task" ? "Tarefa" : "Hábito"}
      </span>
    </button>
  );
}
