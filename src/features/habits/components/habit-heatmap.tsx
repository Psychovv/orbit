"use client";

import React, { useEffect, useMemo, useRef } from "react";
import type { Habit, HabitCheckin } from "../domain/habit.schema";
import {
  computeHabitStreak,
  habitDayStatus,
  type HabitDayStatus,
} from "../domain/habit.streak";
import {
  addDays,
  formatDateKey,
  getStartOfWeek,
  parseDateKey,
} from "@/shared/lib/date-utils";
import { cn } from "@/shared/lib/utils";

const WEEKS = 26;
const WEEKDAY_ROWS = ["Seg", "", "Qua", "", "Sex", "", ""];

const STATUS_CLASS: Record<HabitDayStatus, string> = {
  done: "bg-emerald-500 dark:bg-emerald-500",
  missed: "bg-rose-500/80 dark:bg-rose-500/70",
  open: "bg-zinc-200 dark:bg-zinc-700 ring-1 ring-brand/60",
  off: "bg-zinc-100 dark:bg-zinc-800/60",
};

const STATUS_LABEL: Record<HabitDayStatus, string> = {
  done: "feito",
  missed: "não feito",
  open: "hoje, ainda aberto",
  off: "sem agenda",
};

interface HabitHeatmapProps {
  habit: Habit;
  checkins: HabitCheckin[];
  /** Dia de referência (hoje). */
  asOf: string;
}

/** Quadradinhos estilo "commits" do GitHub: verde = feito, vermelho = perdeu o dia. */
export function HabitHeatmap({ habit, checkins, asOf }: HabitHeatmapProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const weeks = useMemo(() => {
    const firstMonday = addDays(getStartOfWeek(parseDateKey(asOf)), -(WEEKS - 1) * 7);
    return Array.from({ length: WEEKS }, (_, w) =>
      Array.from({ length: 7 }, (_, d) => {
        const date = formatDateKey(addDays(firstMonday, w * 7 + d));
        return { date, status: habitDayStatus(habit, checkins, date, asOf) };
      })
    );
  }, [habit, checkins, asOf]);

  const streak = useMemo(
    () => computeHabitStreak(habit, checkins, asOf),
    [habit, checkins, asOf]
  );

  // Começa mostrando as semanas mais recentes.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);

  return (
    <div className="mt-3 border-t border-zinc-200/60 dark:border-zinc-800/60 pt-3">
      <div className="flex gap-2">
        <div className="flex shrink-0 flex-col gap-[3px] pt-px text-[9px] leading-[12px] text-zinc-400">
          {WEEKDAY_ROWS.map((label, i) => (
            <span key={i} className="h-3">
              {label}
            </span>
          ))}
        </div>
        <div ref={scrollRef} className="overflow-x-auto pb-1">
          <div className="flex gap-[3px]">
            {weeks.map((week) => (
              <div key={week[0].date} className="flex flex-col gap-[3px]">
                {week.map(({ date, status }) => (
                  <span
                    key={date}
                    title={`${date} · ${STATUS_LABEL[status]}`}
                    className={cn("h-3 w-3 rounded-[3px]", STATUS_CLASS[status])}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-3 font-semibold">
          <span className="text-amber-700 dark:text-amber-400">
            🔥 {streak.current} {streak.current === 1 ? "dia" : "dias"} seguidos
          </span>
          <span className="text-zinc-500 dark:text-zinc-400">
            recorde {streak.best}
          </span>
        </div>
        <div className="flex items-center gap-2 text-zinc-400">
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-emerald-500" /> feito
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-rose-500/80" /> perdeu
          </span>
        </div>
      </div>
    </div>
  );
}
