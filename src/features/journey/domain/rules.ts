import type { Priority } from "@/features/tasks/domain/task.schema";

/**
 * Regras de XP da Jornada. A tela "Como funciona" lê daqui, então o texto e o cálculo
 * nunca divergem.
 */
export const XP_RULES = {
  /** Tarefa concluída, antes do multiplicador de prioridade. */
  taskBase: 10,
  priorityMultiplier: { baixa: 1, media: 1.5, alta: 2 } satisfies Record<Priority, number>,
  /** Cada item do checklist marcado na tarefa concluída. */
  checklistItem: 2,
  checklistMax: 10,
  /** 1 XP a cada 5 minutos de foco, até 2h por tarefa. */
  focusSecondsPerXp: 5 * 60,
  focusMaxSeconds: 2 * 60 * 60,
  /** As primeiras tarefas do dia valem XP cheio; as seguintes, uma fração (contra tarefas de mentira). */
  fullXpTasksPerDay: 10,
  extraTaskFactor: 0.2,
  /** Check-in de hábito concluído. */
  habitBase: 15,
  /** +1 XP por dia de sequência, até este teto. */
  habitStreakBonusMax: 15,
  /** Hábito de meta semanal: bônus ao bater a meta da semana. */
  weeklyTargetBonus: 30,
  /** Dia com tudo concluído (tarefas do dia + hábitos agendados) e sem pendências de ontem. */
  dailyQuest: 50,
  /** Mês fechado com economia de pelo menos `monthSavingsMinRate`% da receita. */
  monthSavings: 100,
  monthSavingsMinRate: 10,
  /** Cada categoria com teto que fechou o mês dentro do limite. */
  categoryWithinBudget: 20,
  /** Meta de economia concluída. */
  goalReached: 200,
} as const;

export type XpSource = "task" | "focus" | "habit" | "daily" | "finance";

export const XP_SOURCE_LABELS: Record<XpSource, string> = {
  task: "Tarefas",
  focus: "Foco",
  habit: "Hábitos",
  daily: "Missões",
  finance: "Finanças",
};

export const XP_SOURCES = Object.keys(XP_SOURCE_LABELS) as XpSource[];
