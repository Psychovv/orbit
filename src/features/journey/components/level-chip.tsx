"use client";

import React from "react";
import Link from "next/link";
import { useJourney } from "./journey-provider";
import { RankEmblem } from "./rank-emblem";

/** Nível no cabeçalho, com a barra de XP do nível atual. Leva para a Jornada. */
export function LevelChip() {
  const { journey } = useJourney();
  if (!journey) return null;
  const { level, rank } = journey;

  return (
    <Link
      href="/journey"
      title={`${rank.name} · ${level.xpToNext} XP para o nível ${level.level + 1}`}
      aria-label={`Jornada: nível ${level.level}, classe ${rank.name}`}
      className="hidden items-center gap-2 rounded-xl border border-zinc-200/80 bg-white/60 py-1 pl-1.5 pr-2.5 transition-colors hover:border-brand/40 hover:bg-brand/5 dark:border-zinc-800/80 dark:bg-zinc-900/40 sm:flex"
    >
      <RankEmblem rank={rank.id} size={22} />
      <span className="flex flex-col leading-none">
        <span className="font-mono text-[11px] font-bold text-zinc-800 dark:text-zinc-100">Nv {level.level}</span>
        <span className="mt-1 h-1 w-12 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
          <span
            className="block h-full rounded-full transition-[width] duration-700"
            style={{ width: `${Math.round(level.progress * 100)}%`, background: `linear-gradient(90deg, ${rank.color}, #844DFE)` }}
          />
        </span>
      </span>
    </Link>
  );
}
