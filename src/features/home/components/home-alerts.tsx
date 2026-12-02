"use client";

import Link from "next/link";
import { AlertTriangle, CalendarArrowDown, CheckSquare, Flame, Wallet } from "lucide-react";
import { useOverdueTasks } from "@/features/tasks/hooks/use-overdue-tasks";
import { useBringTasksToToday } from "@/features/tasks/hooks/use-tasks";
import { cn } from "@/shared/lib/utils";
import { useHomeAlerts } from "../hooks/use-home-alerts";
import type { HomeAlertTone } from "../domain/home-alerts";

const TONE_STYLES: Record<HomeAlertTone, string> = {
  danger:
    "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:border-rose-400/20 dark:bg-rose-500/10 dark:text-rose-300",
  warning:
    "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:border-amber-400/20 dark:bg-amber-500/10 dark:text-amber-200",
  info: "border-brand/25 bg-brand/5 text-zinc-700 dark:border-brand/20 dark:bg-brand/10 dark:text-zinc-200",
};

function AlertIcon({ href }: { href: string }) {
  const className = "h-4 w-4 shrink-0 opacity-80";
  if (href === "/habits") return <Flame className={className} />;
  if (href === "/finance") return <Wallet className={className} />;
  if (href === "/tasks") return <CheckSquare className={className} />;
  return <AlertTriangle className={className} />;
}

export function HomeAlerts() {
  const alerts = useHomeAlerts();
  const overdue = useOverdueTasks();
  const bringToToday = useBringTasksToToday();
  if (alerts.length === 0) return null;

  return (
    <ul className="relative mb-8 space-y-2" aria-label="Alertas do dia">
      {alerts.map((alert) => (
        <li
          key={alert.id}
          className={cn("flex items-center rounded-2xl border text-sm font-medium", TONE_STYLES[alert.tone])}
        >
          <Link
            href={alert.href}
            className="flex min-w-0 flex-1 items-start gap-3 px-4 py-3 transition-opacity hover:opacity-90"
          >
            <AlertIcon href={alert.href} />
            <span className="leading-snug">{alert.message}</span>
          </Link>
          {alert.action === "bring-overdue-to-today" && overdue && overdue.length > 0 && (
            <button
              type="button"
              onClick={() => bringToToday.bring(overdue)}
              disabled={bringToToday.isPending}
              className="mr-2 inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-current/20 px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-current/10 disabled:opacity-50"
            >
              <CalendarArrowDown className="h-3.5 w-3.5" />
              Trazer para hoje
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
