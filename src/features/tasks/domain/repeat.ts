import { resetChecklist } from "./checklist";
import { addDays, formatDateKey, monthRange, parseDateKey } from "@/shared/lib/date-utils";
import type { Task, TaskRepeat } from "./task.schema";

export const REPEAT_LABELS: Record<TaskRepeat, string> = {
  daily: "Todo dia",
  weekdays: "Dias úteis",
  weekly: "Toda semana",
  monthly: "Todo mês",
};

const WEEKDAY_NAMES = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

/** Descrição curta para a tarefa de `dateKey`: "Toda quarta", "Todo dia 15". */
export function describeRepeat(repeat: TaskRepeat, dateKey: string): string {
  if (repeat === "weekly") {
    const weekday = parseDateKey(dateKey).getDay();
    return `${weekday === 0 || weekday === 6 ? "Todo" : "Toda"} ${WEEKDAY_NAMES[weekday]}`;
  }
  if (repeat === "monthly") return `Todo dia ${Number(dateKey.slice(8, 10))}`;
  return REPEAT_LABELS[repeat];
}

function nextMonthly(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const next = new Date(y, m, 1);
  const monthKey = formatDateKey(next).slice(0, 7);
  const lastDay = Number(monthRange(monthKey).to.slice(8, 10));
  return `${monthKey}-${String(Math.min(d, lastDay)).padStart(2, "0")}`;
}

/** Próxima data depois de `dateKey` (sem olhar para hoje). */
export function stepRepeat(repeat: TaskRepeat, dateKey: string): string {
  if (repeat === "monthly") return nextMonthly(dateKey);
  const date = parseDateKey(dateKey);
  if (repeat === "daily") return formatDateKey(addDays(date, 1));
  if (repeat === "weekly") return formatDateKey(addDays(date, 7));
  let next = addDays(date, 1);
  while (next.getDay() === 0 || next.getDay() === 6) next = addDays(next, 1);
  return formatDateKey(next);
}

/**
 * Data da próxima ocorrência de uma tarefa concluída. Segue a regra a partir da data da tarefa
 * e pula o que já passou: concluir com atraso não cria outra tarefa atrasada.
 */
export function nextRepeatDate(repeat: TaskRepeat, dateKey: string, today: string): string {
  let next = stepRepeat(repeat, dateKey);
  // Teto de segurança: uma tarefa diária de anos atrás não trava o laço.
  for (let i = 0; next < today && i < 1000; i++) next = stepRepeat(repeat, next);
  return next;
}

/** Campos da próxima ocorrência: mesma tarefa, nova data, sem conclusão nem foco. */
export function nextOccurrenceInput(task: Task, today: string) {
  if (!task.repeat) return null;
  return {
    title: task.title,
    description: task.description,
    date: nextRepeatDate(task.repeat, task.date, today),
    time: task.time,
    categoryId: task.categoryId,
    priority: task.priority,
    repeat: task.repeat,
    checklist: resetChecklist(task.checklist),
  };
}
