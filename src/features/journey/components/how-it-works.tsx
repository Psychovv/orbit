"use client";

import React from "react";
import { xpForLevel } from "../domain/levels";
import { RANKS } from "../domain/ranks";
import { XP_RULES as R } from "../domain/rules";
import { RankEmblem } from "./rank-emblem";

const number = new Intl.NumberFormat("pt-BR");

/** As regras de XP, lidas das mesmas constantes que o cálculo usa. */
export function HowItWorks() {
  const p = R.priorityMultiplier;
  const rules: [string, string][] = [
    [
      "Tarefa concluída",
      `${R.taskBase * p.baixa} XP (baixa), ${R.taskBase * p.media} (média) ou ${R.taskBase * p.alta} (alta), +${R.checklistItem} por item marcado do checklist (até +${R.checklistMax}). Depois da ${R.fullXpTasksPerDay}ª tarefa do dia, cada uma vale ${Math.round(R.extraTaskFactor * 100)}%.`,
    ],
    ["Foco", `+1 XP a cada ${R.focusSecondsPerXp / 60} min de foco, até ${R.focusMaxSeconds / 3600}h por tarefa, contado quando ela é concluída.`],
    [
      "Hábito",
      `${R.habitBase} XP por check-in, +1 por dia de sequência (até +${R.habitStreakBonusMax}). Hábito de meta semanal: +${R.weeklyTargetBonus} ao bater a meta.`,
    ],
    [
      "Missão diária",
      `+${R.dailyQuest} XP no dia em que tudo foi concluído (tarefas do dia e hábitos agendados). Tarefa de ontem pendente bloqueia o bônus até ser concluída ou trazida para hoje.`,
    ],
    [
      "Finanças",
      `No mês fechado: +${R.monthSavings} XP guardando ${R.monthSavingsMinRate}% ou mais da receita e +${R.categoryWithinBudget} por categoria dentro do teto. Meta de economia concluída: +${R.goalReached}.`,
    ],
  ];

  return (
    <section className="rounded-3xl border border-zinc-200/70 bg-white/80 p-5 shadow-sm backdrop-blur-xl dark:border-zinc-800/70 dark:bg-[#100e1e]/80 sm:p-6">
      <h2 className="text-[11px] font-bold uppercase tracking-[0.25em] text-zinc-400 dark:text-zinc-500">Como funciona</h2>
      <dl className="mt-3 space-y-3">
        {rules.map(([title, text]) => (
          <div key={title}>
            <dt className="text-sm font-bold text-zinc-800 dark:text-zinc-100">{title}</dt>
            <dd className="mt-0.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">{text}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-5 text-sm font-bold text-zinc-800 dark:text-zinc-100">Níveis e classes</p>
      <p className="mt-0.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
        Cada nível pede 100 XP a mais que o anterior. O XP sai do seu histórico: desfazer algo tira o XP que ele tinha dado.
      </p>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5">
        {RANKS.map((rank) => (
          <li key={rank.id} className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
            <RankEmblem rank={rank.id} size={18} />
            <span className="font-semibold">{rank.name}</span>
            <span className="ml-auto font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
              Nv {rank.minLevel} · {number.format(xpForLevel(rank.minLevel))} XP
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
