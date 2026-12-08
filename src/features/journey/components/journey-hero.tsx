"use client";

import React from "react";
import { motion } from "motion/react";
import { cn } from "@/shared/lib/utils";
import type { Journey } from "../domain/journey";
import { RankEmblem } from "./rank-emblem";
import { RANK_TEXT, rankVars } from "./rank-style";

const number = new Intl.NumberFormat("pt-BR");

/** Topo da Jornada: classe atual, nível, barra de XP e números do dia. */
export function JourneyHero({ journey }: { journey: Journey }) {
  const { rank, nextRank, level, stats } = journey;
  const unlocked = journey.achievements.filter((a) => a.unlockedOn).length;

  return (
    <section
      style={rankVars(rank)}
      className="relative overflow-hidden rounded-3xl border border-zinc-200/70 bg-white/80 p-6 shadow-sm backdrop-blur-xl dark:border-zinc-800/70 dark:bg-[#100e1e]/80 sm:p-8"
    >
      <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[var(--rank)] opacity-20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-brand opacity-10 blur-3xl" />

      <div className="relative flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:gap-8">
        <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
          <span className="absolute inset-0 rounded-full border border-dashed border-[var(--rank)] opacity-40 motion-safe:animate-[spin_40s_linear_infinite]" />
          <span className="absolute inset-3 rounded-full border border-[var(--rank)] opacity-15" />
          <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 180, damping: 16 }}>
            <RankEmblem rank={rank.id} size={112} glow />
          </motion.div>
        </div>

        <div className="w-full flex-1 text-center sm:text-left">
          <p className={cn("text-[11px] font-bold uppercase tracking-[0.28em]", RANK_TEXT)}>Jornada · Classe</p>
          <h1 className="mt-1 text-4xl font-black tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-5xl">{rank.name}</h1>
          <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">{rank.tagline}</p>

          <div className="mt-5 flex items-end justify-between gap-3">
            <p className="text-zinc-900 dark:text-zinc-50">
              <span className="text-sm font-bold text-zinc-400 dark:text-zinc-500">Nível </span>
              <span className="text-5xl font-black tracking-tight">{level.level}</span>
            </p>
            <p className="pb-1.5 font-mono text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              {number.format(level.xpIntoLevel)} / {number.format(level.levelSpan)} XP
            </p>
          </div>
          <div
            className="mt-2 h-3 overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800/80"
            role="progressbar"
            aria-label="XP no nível atual"
            aria-valuemin={0}
            aria-valuemax={level.levelSpan}
            aria-valuenow={level.xpIntoLevel}
          >
            <motion.div
              className="relative h-full rounded-full"
              style={{ background: `linear-gradient(90deg, var(--rank), #844DFE)` }}
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(2, Math.round(level.progress * 100))}%` }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className="absolute inset-0 bg-[linear-gradient(110deg,transparent_25%,rgba(255,255,255,0.45)_50%,transparent_75%)] bg-[length:200%_100%] motion-safe:animate-[journey-shimmer_2.4s_linear_infinite]" />
            </motion.div>
          </div>
          <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
            Faltam <span className="font-semibold text-zinc-700 dark:text-zinc-200">{number.format(level.xpToNext)} XP</span> para o nível {level.level + 1}
            {nextRank ? (
              <>
                {" "}· <span className="font-semibold text-zinc-700 dark:text-zinc-200">{nextRank.name}</span> no nível {nextRank.minLevel}
              </>
            ) : (
              " · você está na classe máxima"
            )}
          </p>
        </div>
      </div>

      <div className="relative mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <HeroStat label="XP total" value={number.format(journey.totalXp)} />
        <HeroStat label="XP hoje" value={`+${number.format(journey.todayXp)}`} highlight={journey.todayXp > 0} />
        <HeroStat label="Missões seguidas" value={String(stats.currentQuestStreak)} hint={`recorde ${stats.bestQuestStreak}`} />
        <HeroStat label="Conquistas" value={`${unlocked}/${journey.achievements.length}`} />
      </div>
    </section>
  );
}

function HeroStat({ label, value, hint, highlight }: { label: string; value: string; hint?: string; highlight?: boolean }) {
  return (
    <div className="rounded-2xl border border-zinc-200/70 bg-white/60 px-4 py-3 dark:border-zinc-800/70 dark:bg-zinc-900/40">
      <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">{label}</p>
      <p className={cn("mt-1 font-mono text-xl font-black tracking-tight", highlight ? RANK_TEXT : "text-zinc-900 dark:text-zinc-50")}>{value}</p>
      {hint && <p className="text-[10px] text-zinc-400 dark:text-zinc-500">{hint}</p>}
    </div>
  );
}
