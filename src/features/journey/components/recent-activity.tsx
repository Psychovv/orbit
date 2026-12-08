"use client";

import React from "react";
import { addDays, formatDateKey, formatShortDate, parseDateKey, todayKey } from "@/shared/lib/date-utils";
import type { XpEvent } from "../domain/journey";
import { XP_SOURCE_LABELS } from "../domain/rules";
import { SOURCE_COLORS } from "./xp-breakdown";

const LIMIT = 14;

function dayLabel(date: string, today: string): string {
  if (date === today) return "Hoje";
  if (date === formatDateKey(addDays(parseDateKey(today), -1))) return "Ontem";
  return formatShortDate(date);
}

/** Últimos ganhos de XP, para ver de onde veio cada ponto. */
export function RecentActivity({ events }: { events: XpEvent[] }) {
  const today = todayKey();
  const recent = events.slice(0, LIMIT);

  return (
    <section className="rounded-3xl border border-zinc-200/70 bg-white/80 p-5 shadow-sm backdrop-blur-xl dark:border-zinc-800/70 dark:bg-[#100e1e]/80 sm:p-6">
      <h2 className="text-[11px] font-bold uppercase tracking-[0.25em] text-zinc-400 dark:text-zinc-500">Atividade recente</h2>
      {recent.length === 0 ? (
        <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-400">
          Ainda sem XP. Conclua uma tarefa ou faça o check-in de um hábito para começar.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
          {recent.map((event) => (
            <li key={event.id} className="flex items-center gap-3 py-2.5">
              <span className="w-12 shrink-0 font-mono text-[11px] text-zinc-400 dark:text-zinc-500">{dayLabel(event.date, today)}</span>
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: SOURCE_COLORS[event.source] }} title={XP_SOURCE_LABELS[event.source]} />
              <span className="min-w-0 flex-1 truncate text-sm text-zinc-700 dark:text-zinc-200">{event.label}</span>
              <span className="shrink-0 font-mono text-xs font-bold text-brand dark:text-brand-soft">+{event.xp}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
