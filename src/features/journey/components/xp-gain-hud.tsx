"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import type { HudGain } from "../data/journey-store";
import { describeSources } from "../domain/celebrations";
import type { LevelProgress } from "../domain/levels";
import type { Rank } from "../domain/ranks";
import type { XpSource } from "../domain/rules";
import { RankEmblem } from "./rank-emblem";

const VISIBLE_MS = 2800;

/**
 * Aviso flutuante de XP ganho, no rodapé. Ganhos seguidos somam no mesmo aviso, e a barra mostra
 * o progresso no nível.
 */
export function XpGainHud({ gain, level, rank }: { gain: HudGain | null; level: LevelProgress; rank: Rank }) {
  const [shown, setShown] = useState<{ xp: number; sources: XpSource[]; headline: string } | null>(null);
  const lastKey = useRef<number | null>(null);

  useEffect(() => {
    if (!gain || gain.key === lastKey.current) return;
    lastKey.current = gain.key;
    setShown((current) =>
      current
        ? { xp: current.xp + gain.xp, sources: [...new Set([...gain.sources, ...current.sources])], headline: gain.headline }
        : { xp: gain.xp, sources: gain.sources, headline: gain.headline }
    );
    const timer = window.setTimeout(() => setShown(null), VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [gain]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[95] flex justify-center px-4" aria-live="polite">
      <AnimatePresence>
        {shown && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
            className="flex items-center gap-3 rounded-2xl border bg-white/90 px-4 py-2.5 shadow-xl backdrop-blur-xl dark:bg-[#100e1e]/90"
            style={{ borderColor: `${rank.color}66`, boxShadow: `0 10px 40px -12px ${rank.color}99` }}
          >
            <RankEmblem rank={rank.id} size={34} glow />
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <motion.span
                  key={shown.xp}
                  initial={{ scale: 1.35 }}
                  animate={{ scale: 1 }}
                  className="text-lg font-black tracking-tight text-brand dark:text-brand-soft"
                >
                  +{shown.xp} XP
                </motion.span>
                <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">{describeSources(shown.sources)}</span>
              </div>
              <p className="max-w-[230px] truncate text-[11px] text-zinc-500 dark:text-zinc-400">{shown.headline}</p>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-1.5 w-44 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: `linear-gradient(90deg, ${rank.color}, #844DFE)` }}
                    initial={false}
                    animate={{ width: `${Math.round(level.progress * 100)}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                  />
                </div>
                <span className="font-mono text-[10px] font-bold text-zinc-500 dark:text-zinc-400">Nv {level.level}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>,
    document.body
  );
}
