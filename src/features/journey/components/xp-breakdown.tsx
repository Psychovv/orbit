"use client";

import React from "react";
import { motion } from "motion/react";
import type { Journey } from "../domain/journey";
import { XP_SOURCE_LABELS, XP_SOURCES, type XpSource } from "../domain/rules";

export const SOURCE_COLORS: Record<XpSource, string> = {
  task: "#844DFE",
  focus: "#38bdf8",
  habit: "#f59e0b",
  daily: "#f472b6",
  finance: "#10b981",
};

const number = new Intl.NumberFormat("pt-BR");

/** De onde vem o XP (por módulo) e os recordes da Jornada. */
export function XpBreakdown({ journey }: { journey: Journey }) {
  const total = journey.totalXp;
  const sources = [...XP_SOURCES].sort((a, b) => journey.bySource[b] - journey.bySource[a]);
  const { stats } = journey;
  const focusHours = stats.focusSeconds / 3600;

  return (
    <section className="rounded-3xl border border-zinc-200/70 bg-white/80 p-5 shadow-sm backdrop-blur-xl dark:border-zinc-800/70 dark:bg-[#100e1e]/80 sm:p-6">
      <h2 className="text-[11px] font-bold uppercase tracking-[0.25em] text-zinc-400 dark:text-zinc-500">De onde vem seu XP</h2>
      <ul className="mt-4 space-y-3">
        {sources.map((source, i) => {
          const value = journey.bySource[source];
          const share = total > 0 ? value / total : 0;
          return (
            <li key={source}>
              <div className="mb-1 flex items-baseline justify-between text-sm">
                <span className="flex items-center gap-2 font-semibold text-zinc-700 dark:text-zinc-200">
                  <span className="h-2 w-2 rounded-full" style={{ background: SOURCE_COLORS[source] }} />
                  {XP_SOURCE_LABELS[source]}
                </span>
                <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                  {number.format(value)} XP · {Math.round(share * 100)}%
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800/80">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: SOURCE_COLORS[source] }}
                  initial={{ width: 0 }}
                  animate={{ width: `${share * 100}%` }}
                  transition={{ duration: 0.9, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
            </li>
          );
        })}
      </ul>

      <h2 className="mt-7 text-[11px] font-bold uppercase tracking-[0.25em] text-zinc-400 dark:text-zinc-500">Recordes</h2>
      <dl className="mt-3 grid grid-cols-2 gap-2.5">
        <Record label="Tarefas concluídas" value={number.format(stats.tasksCompleted)} />
        <Record label="Horas de foco" value={focusHours >= 10 ? number.format(Math.round(focusHours)) : focusHours.toFixed(1).replace(".", ",")} />
        <Record label="Check-ins" value={number.format(stats.checkins)} />
        <Record label="Missões cumpridas" value={number.format(stats.questsCompleted)} />
        <Record label="Missões seguidas" value={`${stats.bestQuestStreak} dias`} />
        <Record label="Maior sequência de um hábito" value={`${stats.bestHabitStreak} dias`} />
      </dl>
    </section>
  );
}

function Record({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-zinc-100/70 px-3 py-2.5 dark:bg-zinc-800/40">
      <dt className="text-[10px] font-semibold leading-tight text-zinc-500 dark:text-zinc-400">{label}</dt>
      <dd className="mt-0.5 font-mono text-lg font-black text-zinc-900 dark:text-zinc-50">{value}</dd>
    </div>
  );
}
