"use client";

import React from "react";
import { motion } from "motion/react";
import type { Task, TaskCategory } from "../domain/task.schema";
import { formatFocusDuration } from "../domain/focus";
import { isCompleted } from "../domain/task.selectors";
import { useFocusElapsed, useFocusSession } from "../hooks/use-focus-session";
import { useTaskDialogs } from "./task-dialogs";
import { Check, Clock, ListChecks, Repeat, Timer, Trash2 } from "lucide-react";
import { checklistProgress } from "../domain/checklist";
import { describeRepeat } from "../domain/repeat";
import { triggerCosmicCelebration } from "@/shared/effects/confetti";
import { cn } from "@/shared/lib/utils";

interface TaskItemProps {
  task: Task;
  category?: TaskCategory;
  onToggleComplete: (task: Task) => void;
  onDelete: (task: Task) => void;
}

export function TaskItem({ task, category, onToggleComplete, onDelete }: TaskItemProps) {
  const completed = isCompleted(task);
  const dialogs = useTaskDialogs();
  const session = useFocusSession();
  const elapsed = useFocusElapsed(task);
  const checklist = checklistProgress(task.checklist);
  const running = session.active?.id === task.id;

  const handleToggle = () => {
    if (!completed) {
      triggerCosmicCelebration();
    }
    onToggleComplete(task);
  };

  return (
    <motion.div
      data-clawd-perch=""
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.18 }}
      className={cn(
        "group relative flex flex-col gap-2 rounded-xl p-3.5 transition-all duration-200 border",
        completed
          ? "bg-zinc-50/70 dark:bg-zinc-900/30 border-zinc-200/50 dark:border-zinc-800/40 opacity-60"
          : "bg-white dark:bg-[#121020] border-zinc-200/80 dark:border-zinc-800/80 shadow-xs hover:border-brand/40 dark:hover:border-brand/30"
      )}
    >
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <button
          onClick={(event) => {
            event.stopPropagation();
            handleToggle();
          }}
          className={cn(
            "relative mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition-all cursor-pointer",
            completed
              ? "bg-brand border-brand text-white shadow-xs"
              : "border-zinc-300 dark:border-zinc-600 bg-white/50 dark:bg-zinc-800/50 hover:border-brand dark:hover:border-brand"
          )}
          aria-label={completed ? "Desmarcar tarefa" : "Concluir tarefa"}
        >
          {completed && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 500, damping: 25 }}
            >
              <Check className="w-3 h-3 stroke-[3]" />
            </motion.div>
          )}
        </button>

        {/* Task Title & Description with normal, spacious word-wrap */}
        <button
          type="button"
          onClick={() => dialogs.openTask(task.id)}
          className="flex-1 min-w-0 text-left cursor-pointer"
        >
          <p
            className={cn(
              "text-sm font-medium leading-relaxed whitespace-normal break-words transition-colors",
              completed
                ? "line-through text-zinc-400 dark:text-zinc-500"
                : "text-zinc-900 dark:text-zinc-100"
            )}
          >
            {task.title}
          </p>

          {task.description && (
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 whitespace-normal break-words leading-relaxed">
              {task.description}
            </p>
          )}
        </button>

        {/* Delete action button */}
        <button
          onClick={(event) => {
            event.stopPropagation();
            onDelete(task);
          }}
          className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 p-1 rounded-md text-zinc-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all cursor-pointer shrink-0"
          title="Excluir tarefa"
          aria-label={`Excluir ${task.title}`}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Discreet metadata row: Category tag & optional time */}
      <div className="flex items-center justify-between gap-2 pt-1 pl-7.5">
        {/* Discreet Category Tag */}
        {category ? (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-300 border border-zinc-200/60 dark:border-zinc-700/50">
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: category.color || "var(--color-brand)" }}
            />
            <span>{category.name}</span>
          </span>
        ) : (
          <span className="text-[11px] text-zinc-400">Geral</span>
        )}

        {/* Time (if present) */}
        <span className="inline-flex items-center gap-2 text-[11px] text-zinc-400 dark:text-zinc-500 font-mono">
          {(running || elapsed > 0) && (
            <span className="inline-flex items-center gap-1">
              <Timer className={cn("w-3 h-3", running && "text-brand")} />
              <span className={cn(running && "text-brand dark:text-brand-soft")}>
                {formatFocusDuration(elapsed)}
              </span>
            </span>
          )}
          {checklist && (
            <span
              className={cn(
                "inline-flex items-center gap-1",
                checklist.done === checklist.total && "text-emerald-600 dark:text-emerald-400"
              )}
              aria-label={`Checklist: ${checklist.done} de ${checklist.total}`}
            >
              <ListChecks className="w-3 h-3" />
              <span>
                {checklist.done}/{checklist.total}
              </span>
            </span>
          )}
          {task.repeat && (
            <span
              className="inline-flex items-center"
              title={describeRepeat(task.repeat, task.date)}
              aria-label={`Repete: ${describeRepeat(task.repeat, task.date)}`}
            >
              <Repeat className="w-3 h-3 text-brand/70" />
            </span>
          )}
          {task.time && (
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3 text-zinc-400" />
              <span>{task.time}</span>
            </span>
          )}
        </span>
      </div>
    </motion.div>
  );
}
