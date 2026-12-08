"use client";

import React from "react";
import {
  CalendarCheck,
  Crown,
  Flag,
  Footprints,
  Gauge,
  Infinity as InfinityIcon,
  ListChecks,
  Lock,
  Moon,
  Orbit,
  PiggyBank,
  Repeat,
  Shield,
  Sprout,
  Sunrise,
  Swords,
  Timer,
  Vault,
  WavesArrowDown,
  type LucideIcon,
} from "lucide-react";
import { formatShortDate } from "@/shared/lib/date-utils";
import { cn } from "@/shared/lib/utils";
import type { AchievementIcon, AchievementStatus } from "../domain/achievements";

const ICONS: Record<AchievementIcon, LucideIcon> = {
  footprints: Footprints,
  "list-checks": ListChecks,
  orbit: Orbit,
  flag: Flag,
  waves: WavesArrowDown,
  timer: Timer,
  sprout: Sprout,
  repeat: Repeat,
  shield: Shield,
  infinity: InfinityIcon,
  swords: Swords,
  "calendar-check": CalendarCheck,
  crown: Crown,
  sunrise: Sunrise,
  moon: Moon,
  "piggy-bank": PiggyBank,
  gauge: Gauge,
  vault: Vault,
};

/** Conquistas: desbloqueadas primeiro (mais recentes antes), depois as mais perto de sair. */
export function AchievementsGrid({ achievements }: { achievements: AchievementStatus[] }) {
  const unlocked = achievements.filter((a) => a.unlockedOn).sort((a, b) => (b.unlockedOn ?? "").localeCompare(a.unlockedOn ?? ""));
  const locked = achievements.filter((a) => !a.unlockedOn).sort((a, b) => b.current / b.target - a.current / a.target);

  return (
    <section className="rounded-3xl border border-zinc-200/70 bg-white/80 p-5 shadow-sm backdrop-blur-xl dark:border-zinc-800/70 dark:bg-[#100e1e]/80 sm:p-6">
      <div className="flex items-end justify-between gap-3">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.25em] text-zinc-400 dark:text-zinc-500">Conquistas</h2>
        <span className="font-mono text-xs font-bold text-zinc-500 dark:text-zinc-400">
          {unlocked.length} de {achievements.length}
        </span>
      </div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[...unlocked, ...locked].map((achievement) => (
          <li key={achievement.id}>
            <AchievementCard achievement={achievement} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function AchievementCard({ achievement }: { achievement: AchievementStatus }) {
  const Icon = ICONS[achievement.icon];
  const done = achievement.unlockedOn !== null;
  const ratio = Math.min(1, achievement.current / achievement.target);

  return (
    <div
      className={cn(
        "flex h-full gap-3 rounded-2xl border p-3.5 transition-colors",
        done
          ? "border-amber-300/60 bg-gradient-to-br from-amber-50 to-white dark:border-amber-400/25 dark:from-amber-400/10 dark:to-transparent"
          : "border-zinc-200/80 bg-white/40 dark:border-zinc-800/80 dark:bg-zinc-900/20"
      )}
    >
      <span
        className={cn(
          "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl",
          done
            ? "bg-gradient-to-br from-amber-300 to-brand text-white shadow-[0_0_18px_-4px_rgba(251,191,36,0.7)]"
            : "bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500"
        )}
      >
        <Icon className="h-5 w-5" />
        {!done && (
          <span className="absolute -bottom-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-white shadow-sm dark:bg-zinc-900">
            <Lock className="h-2.5 w-2.5" />
          </span>
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn("text-sm font-bold", done ? "text-zinc-900 dark:text-zinc-50" : "text-zinc-600 dark:text-zinc-300")}>{achievement.title}</p>
        <p className="mt-0.5 text-xs leading-snug text-zinc-500 dark:text-zinc-400">{achievement.description}</p>
        {done ? (
          <p className="mt-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">Desbloqueada em {formatShortDate(achievement.unlockedOn!)}</p>
        ) : achievement.target > 1 ? (
          <div className="mt-2">
            <div className="h-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
              <div className="h-full rounded-full bg-brand/70" style={{ width: `${ratio * 100}%` }} />
            </div>
            <p className="mt-1 font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
              {achievement.current}/{achievement.target} {achievement.unit}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
