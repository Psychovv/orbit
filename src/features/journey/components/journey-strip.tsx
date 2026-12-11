"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Swords } from "lucide-react";
import { GlowCard } from "@/shared/effects/glow-card";
import { cn } from "@/shared/lib/utils";
import { useJourney } from "./journey-provider";
import { RankEmblem } from "./rank-emblem";
import { RANK_TEXT, rankVars } from "./rank-style";

/** Faixa da Jornada no hub: classe, nível, barra de XP e a missão do dia. */
export function JourneyStrip() {
  const { journey, awakened } = useJourney();
  if (!journey) return null;
  const { level, rank, quest } = journey;
  const total = quest.objectives.length;

  return (
    <Link href="/journey" className="group relative mb-6 block" style={rankVars(rank)}>
      <GlowCard data-clawd-perch="" glowColor="purple" className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5">
        <div className="flex items-center gap-4 sm:flex-1">
          <RankEmblem rank={rank.id} size={52} glow />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-lg font-black tracking-tight text-zinc-900 dark:text-zinc-50">Nível {level.level}</span>
              <span className={cn("text-sm font-bold", RANK_TEXT)}>{rank.name}</span>
              {awakened === false && (
                <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">Novo</span>
              )}
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800/80">
              <div
                className="h-full rounded-full transition-[width] duration-700"
                style={{ width: `${Math.max(2, Math.round(level.progress * 100))}%`, background: "linear-gradient(90deg, var(--rank), #844DFE)" }}
              />
            </div>
            <p className="mt-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              {level.xpToNext} XP para o nível {level.level + 1}
              {journey.todayXp > 0 ? ` · +${journey.todayXp} hoje` : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-zinc-200/70 pt-3 dark:border-zinc-800/70 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
          <div className="flex items-center gap-2.5">
            <span
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-xl",
                quest.completed ? "bg-amber-400/15 text-amber-500" : "bg-brand/10 text-brand dark:text-brand-soft"
              )}
            >
              <Swords className="h-4.5 w-4.5" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">Missão diária</p>
              <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">
                {total === 0
                  ? "Nada para hoje"
                  : quest.completed
                    ? `Cumprida · +${quest.rewardXp} XP`
                    : `${quest.doneCount} de ${total} · +${quest.rewardXp} XP`}
              </p>
            </div>
          </div>
          <ArrowRight className="h-5 w-5 text-zinc-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand dark:text-zinc-600" />
        </div>
      </GlowCard>
    </Link>
  );
}
