"use client";

import React from "react";
import { Lock, Play } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { RANKS, rankIndex, type RankId } from "../domain/ranks";
import { RankEmblem } from "./rank-emblem";
import { RANK_TEXT, rankVars } from "./rank-style";

/** Em desenvolvimento dá para ver a animação de qualquer classe, mesmo bloqueada. */
const PREVIEW_ALL = process.env.NODE_ENV !== "production";

/** As oito classes, com a atual em destaque. As alcançadas tocam a ascensão de novo. */
export function RankLadder({ current, level, onReplay }: { current: RankId; level: number; onReplay: (rank: RankId) => void }) {
  const currentIndex = rankIndex(current);

  return (
    <section className="rounded-3xl border border-zinc-200/70 bg-white/80 p-5 shadow-sm backdrop-blur-xl dark:border-zinc-800/70 dark:bg-[#100e1e]/80 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.25em] text-zinc-400 dark:text-zinc-500">Classes</h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Toque numa classe já alcançada para rever a ascensão.</p>
        </div>
        {PREVIEW_ALL && (
          <span className="rounded-full bg-amber-400/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-300">
            Dev: prévia de todas liberada
          </span>
        )}
      </div>

      <ol className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
        {RANKS.map((rank, i) => {
          const reached = i <= currentIndex;
          const isCurrent = i === currentIndex;
          const playable = reached || PREVIEW_ALL;
          return (
            <li key={rank.id} style={rankVars(rank)}>
              <button
                type="button"
                disabled={!playable}
                onClick={() => onReplay(rank.id)}
                aria-label={reached ? `Rever a ascensão de ${rank.name}` : `${rank.name}, a partir do nível ${rank.minLevel}`}
                className={cn(
                  "group relative flex h-full w-full flex-col items-center rounded-2xl border px-2 pb-3 pt-4 text-center transition-all",
                  isCurrent
                    ? "border-[var(--rank)] bg-[var(--rank)]/10 shadow-[0_0_24px_-8px_var(--rank)]"
                    : reached
                      ? "border-zinc-200/80 hover:border-[var(--rank)] dark:border-zinc-800/80"
                      : "border-dashed border-zinc-200 dark:border-zinc-800",
                  playable ? "cursor-pointer hover:-translate-y-0.5" : "cursor-default"
                )}
              >
                <RankEmblem rank={rank.id} size={52} locked={!reached} glow={isCurrent} />
                <span className={cn("mt-2 text-xs font-bold leading-tight", reached ? "text-zinc-800 dark:text-zinc-100" : "text-zinc-400 dark:text-zinc-500")}>
                  {rank.name}
                </span>
                <span className="mt-0.5 font-mono text-[10px] text-zinc-400 dark:text-zinc-500">Nv {rank.minLevel}+</span>
                {isCurrent ? (
                  <span className={cn("mt-1.5 text-[10px] font-bold uppercase tracking-wider", RANK_TEXT)}>Atual · Nv {level}</span>
                ) : reached ? (
                  <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-zinc-400 opacity-0 transition-opacity group-hover:opacity-100 dark:text-zinc-500">
                    <Play className="h-2.5 w-2.5" /> Rever
                  </span>
                ) : (
                  <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-zinc-400 dark:text-zinc-500">
                    {PREVIEW_ALL ? <Play className="h-2.5 w-2.5" /> : <Lock className="h-2.5 w-2.5" />}
                    {PREVIEW_ALL ? "Prévia" : "Bloqueada"}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
