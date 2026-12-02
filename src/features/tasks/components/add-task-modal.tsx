"use client";

import React, { useState } from "react";
import type { CreateTaskInput, Priority, TaskCategory, TaskRepeat } from "../domain/task.schema";
import { describeRepeat } from "../domain/repeat";
import { WEEK_DAYS } from "../domain/week-days";
import { Dialog } from "@/shared/ui/dialog";
import { Input, Textarea } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { type DayOfWeek, getDayOfWeek, getWeekDays, parseDateKey, todayKey } from "@/shared/lib/date-utils";
import { Plus, Clock, Flag, Calendar, Check } from "lucide-react";
import { cn } from "@/shared/lib/utils";

export interface TaskFormDefaults {
  date?: string;
  title?: string;
  description?: string;
  time?: string;
  categoryId?: string | null;
  priority?: Priority;
  repeat?: TaskRepeat;
}

const REPEAT_OPTIONS: TaskRepeat[] = ["daily", "weekdays", "weekly", "monthly"];

/** `none`: não repete; `copies`: cria N cópias agora (só na criação); o resto é repetição contínua. */
type RepeatChoice = "none" | "copies" | TaskRepeat;

interface AddTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: TaskCategory[];
  defaults: TaskFormDefaults;
  onSubmit: (input: CreateTaskInput & { recurrence?: import("../domain/recurrence").Recurrence }) => void;
}

const PRIORITY_OPTIONS: { value: Priority; label: string; color: string }[] = [
  { value: "baixa", label: "Baixa", color: "text-blue-500 bg-blue-500/10 border-blue-300 dark:border-blue-800" },
  { value: "media", label: "Média", color: "text-amber-500 bg-amber-500/10 border-amber-300 dark:border-amber-800" },
  { value: "alta", label: "Alta", color: "text-rose-500 bg-rose-500/10 border-rose-300 dark:border-rose-800" },
];

export function AddTaskModal({ isOpen, onClose, categories, defaults, onSubmit }: AddTaskModalProps) {
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Nova Tarefa"
      description="Agende uma tarefa ou compromisso para a sua semana."
      className="max-w-lg"
    >
      <TaskForm
        categories={categories}
        defaults={defaults}
        onClose={onClose}
        onSubmit={(input) =>
          onSubmit({
            ...input,
            description: input.description ?? undefined,
            time: input.time ?? undefined,
            repeat: input.repeat ?? undefined,
          })
        }
        submitLabel="Adicionar Tarefa"
        allowCopies
      />
    </Dialog>
  );
}

export function TaskForm({
  categories,
  defaults,
  onClose,
  onSubmit,
  submitLabel,
  allowEmptyCategory = false,
  allowCopies = false,
}: {
  categories: TaskCategory[];
  defaults: TaskFormDefaults;
  onClose: () => void;
  onSubmit: (input: {
    title: string;
    description: string | null;
    date: string;
    time: string | null;
    categoryId: string | null;
    priority: Priority;
    repeat: TaskRepeat | null;
    recurrence?: import("../domain/recurrence").Recurrence;
  }) => void;
  submitLabel: string;
  allowEmptyCategory?: boolean;
  /** Oferece "criar cópias" (gera várias tarefas de uma vez); só faz sentido ao criar. */
  allowCopies?: boolean;
}) {
  const [title, setTitle] = useState(defaults.title ?? "");
  const [description, setDescription] = useState(defaults.description ?? "");
  const [date, setDate] = useState(defaults.date ?? todayKey());
  const [categoryId, setCategoryId] = useState<string | null>(
    defaults.categoryId && categories.some((c) => c.id === defaults.categoryId)
      ? defaults.categoryId
      : allowEmptyCategory
        ? (defaults.categoryId ?? null)
        : categories[0]?.id ?? null
  );
  const [priority, setPriority] = useState<Priority>(defaults.priority ?? "media");
  const [time, setTime] = useState(defaults.time ?? "");
  const [repeatChoice, setRepeatChoice] = useState<RepeatChoice>(defaults.repeat ?? "none");
  const [recurrencePattern, setRecurrencePattern] = useState<"daily" | "weekly" | "monthly">("daily");
  const [recurrenceCount, setRecurrenceCount] = useState(7);

  const day = getDayOfWeek(date);

  const handleDaySelect = (dayKey: DayOfWeek) => {
    const matched = getWeekDays(parseDateKey(date)).find((wd) => wd.dayOfWeek === dayKey);
    if (matched) setDate(matched.date);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || (!allowEmptyCategory && categories.length > 0 && !categoryId)) return;

    onSubmit({
      title: title.trim(),
      description: description.trim() || null,
      date,
      time: time || null,
      categoryId,
      priority,
      repeat: repeatChoice === "none" || repeatChoice === "copies" ? null : repeatChoice,
      ...(repeatChoice === "copies" && { recurrence: { pattern: recurrencePattern, count: recurrenceCount } }),
    });
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Title */}
      <Input
        label="Título"
        placeholder="ex: Treinar guitarra, ler artigo, estudar..."
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
        autoFocus
      />

      {/* Date & Day of Week Selector */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-brand" /> Data da Tarefa
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="text-xs font-mono font-medium px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/50 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-brand cursor-pointer"
          />
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {WEEK_DAYS.map((wd) => (
            <button
              type="button"
              key={wd.key}
              onClick={() => handleDaySelect(wd.key)}
              className={cn(
                "flex flex-col items-center justify-center py-2 px-1 rounded-xl text-xs font-bold transition-all cursor-pointer border",
                day === wd.key
                  ? "bg-brand text-white border-brand shadow-sm shadow-brand/30"
                  : "bg-white/70 dark:bg-zinc-900/40 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
              )}
            >
              <span>{wd.shortName}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Category Selector */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 uppercase tracking-wider">
          Categoria
        </label>
        <div className="flex flex-wrap gap-2">
          {allowEmptyCategory && (
            <button
              type="button"
              onClick={() => setCategoryId(null)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer border",
                categoryId === null
                  ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-brand ring-1 ring-brand"
                  : "bg-white/60 dark:bg-zinc-900/30 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300"
              )}
            >
              Geral
            </button>
          )}
          {categories.map((cat) => (
            <button
              type="button"
              key={cat.id}
              onClick={() => setCategoryId(cat.id)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer border",
                categoryId === cat.id
                  ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-brand ring-1 ring-brand"
                  : "bg-white/60 dark:bg-zinc-900/30 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300"
              )}
            >
              <span>{cat.icon}</span>
              <span>{cat.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Priority & Time */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
            <Flag className="w-3.5 h-3.5" /> Prioridade
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {PRIORITY_OPTIONS.map((opt) => (
              <button
                type="button"
                key={opt.value}
                onClick={() => setPriority(opt.value)}
                className={cn(
                  "py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer text-center",
                  priority === opt.value
                    ? `${opt.color} ring-1 ring-brand/40 font-bold`
                    : "bg-white/40 dark:bg-zinc-900/30 text-zinc-500 border-zinc-200 dark:border-zinc-800"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" /> Horário (Opcional)
          </label>
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="flex h-10 w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/40 px-3 py-1.5 text-sm text-zinc-900 dark:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/20"
          />
        </div>
      </div>

      {/* Repeat */}
      <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/50">
        <label
          htmlFor="task-repeat"
          className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 uppercase tracking-wider"
        >
          Repetir
        </label>
        <select
          id="task-repeat"
          value={repeatChoice}
          onChange={(e) => setRepeatChoice(e.target.value as RepeatChoice)}
          className="flex h-10 w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/40 px-3 text-sm text-zinc-900 dark:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/20"
        >
          <option value="none">Não repete</option>
          {REPEAT_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {describeRepeat(option, date)}
            </option>
          ))}
          {allowCopies && <option value="copies">Criar cópias agora…</option>}
        </select>
        {repeatChoice !== "none" && repeatChoice !== "copies" && (
          <p className="text-xs text-zinc-500">Ao concluir, a próxima já aparece no calendário.</p>
        )}
        {repeatChoice === "copies" && (
          <div className="flex items-center gap-3">
            <select
              value={recurrencePattern}
              onChange={(e) => setRecurrencePattern(e.target.value as "daily" | "weekly" | "monthly")}
              aria-label="Intervalo das cópias"
              className="flex h-9 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-sm"
            >
              <option value="daily">Diariamente</option>
              <option value="weekly">Semanalmente</option>
              <option value="monthly">Mensalmente</option>
            </select>
            <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
              por
              <input
                type="number"
                min="2"
                max="100"
                value={recurrenceCount}
                onChange={(e) => setRecurrenceCount(Number(e.target.value))}
                aria-label="Quantidade de cópias"
                className="w-16 h-9 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2 py-1.5 text-sm text-center"
              />
              vezes
            </div>
          </div>
        )}
      </div>

      {/* Notes / Description */}
      <Textarea
        label="Observações (Opcional)"
        placeholder="ex: Focar em metrônomo a 120bpm, ler 20 páginas..."
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary">
          {submitLabel === "Adicionar Tarefa" ? <Plus className="w-4 h-4" /> : <Check className="w-4 h-4" />}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
