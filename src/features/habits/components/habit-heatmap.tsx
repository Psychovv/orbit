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
  formatShortDate,
  getStartOfWeek,
  parseDateKey,
} from "@/shared/lib/date-utils";
import { cn } from "@/shared/lib/utils";

const WEEKDAY_ROWS = ["S", "T", "Q", "Q", "S", "S", "D"];

const STATUS_CLASS: Record<HabitDayStatus, string> = {
  done: "bg-emerald-500/90 dark:bg-emerald-500/80",
  missed: "bg-rose-500/75 dark:bg-rose-500/60",
  open: "bg-zinc-100 dark:bg-zinc-800 outline-dashed outline-1 -outline-offset-1 outline-brand/70",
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
  /** Quantas semanas mostrar (colunas). */
  weeks?: number;
  /** `board`: quadrados grandes com emoji; `compact`: estilo GitHub miúdo. */
  variant?: "board" | "compact";
}

/** Quadro de streak estilo "commits" do GitHub: verde = feito, vermelho = perdeu o dia. */
export function HabitHeatmap({
  habit,
  checkins,
  asOf,
  weeks: weekCount = 10,
  variant = "board",
}: HabitHeatmapProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const isBoard = variant === "board";

  const weeks = useMemo(() => {
    const firstMonday = addDays(
      getStartOfWeek(parseDateKey(asOf)),
      -(weekCount - 1) * 7
    );
    return Array.from({ length: weekCount }, (_, w) =>
      Array.from({ length: 7 }, (_, d) => {
        const date = formatDateKey(addDays(firstMonday, w * 7 + d));
        return { date, status: habitDayStatus(habit, checkins, date, asOf) };
      })
    );
  }, [habit, checkins, asOf, weekCount]);

  const streak = useMemo(
    () => computeHabitStreak(habit, checkins, asOf),
    [habit, checkins, asOf]
  );

  const totals = useMemo(() => {
    let done = 0;
    let missed = 0;
    for (const week of weeks) {
      for (const { status } of week) {
        if (status === "done") done += 1;
        else if (status === "missed") missed += 1;
      }
    }
    return { done, missed };
  }, [weeks]);

  // Começa mostrando as semanas mais recentes.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);

  const unit =
    habit.frequencyType === "weekly_target"
      ? streak.current === 1
        ? "semana"
        : "semanas"
      : streak.current === 1
        ? "dia"
        : "dias";

  const cell = isBoard ? "h-5 w-5 rounded-[5px]" : "h-3 w-3 rounded-[3px]";
  const gap = isBoard ? "gap-1" : "gap-[3px]";

  return (
    <div className="mt-3 border-t border-zinc-200/60 dark:border-zinc-800/60 pt-3">
      <div className={cn("flex", isBoard ? "gap-1.5" : "gap-2")}>
        <div
          className={cn(
            "flex shrink-0 flex-col text-zinc-400",
            gap,
            isBoard ? "text-[9px] leading-5" : "text-[8px] leading-3"
          )}
          aria-hidden
        >
          {WEEKDAY_ROWS.map((label, i) => (
            <span key={i} className={isBoard ? "h-5" : "h-3"}>
              {label}
            </span>
          ))}
        </div>
        <div ref={scrollRef} className="min-w-0 overflow-x-auto pb-1">
          <div className={cn("flex", gap)}>
            {weeks.map((week) => (
              <div key={week[0].date} className={cn("flex flex-col", gap)}>
                {week.map(({ date, status }) => (
                  <span
                    key={date}
                    title={`${formatShortDate(date)} · ${STATUS_LABEL[status]}`}
                    className={cn(
                      "flex shrink-0 items-center justify-center select-none",
                      cell,
                      STATUS_CLASS[status]
                    )}
                  >
                    {isBoard && status === "done" ? (
                      <span className="text-[11px] leading-none">{habit.icon}</span>
                    ) : null}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-end justify-between gap-2">
        <div className="flex items-baseline gap-1.5">
          <span className="text-lg leading-none">🔥</span>
          <span className="text-xl font-bold leading-none tabular-nums text-amber-600 dark:text-amber-400">
            {streak.current}
          </span>
          <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
            {unit} de streak
          </span>
          {streak.status === "at_risk" && streak.current > 0 ? (
            <span className="text-[10px] font-medium text-amber-600/80 dark:text-amber-400/80">
              · em risco
            </span>
          ) : null}
        </div>
        <div className="flex items-center gap-2.5 text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
          <span>🏆 recorde {streak.best}</span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-emerald-500" />
            {totals.done}
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-rose-500/80" />
            {totals.missed}
          </span>
        </div>
      </div>
    </div>
  );
}
