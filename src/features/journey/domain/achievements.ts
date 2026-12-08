/**
 * Conquistas da Jornada: todas calculadas do histórico, com o dia em que foram desbloqueadas
 * e o progresso das que ainda faltam.
 */

export type AchievementIcon =
  | "footprints"
  | "list-checks"
  | "orbit"
  | "flag"
  | "waves"
  | "timer"
  | "sprout"
  | "repeat"
  | "shield"
  | "infinity"
  | "swords"
  | "calendar-check"
  | "crown"
  | "sunrise"
  | "moon"
  | "piggy-bank"
  | "gauge"
  | "vault";

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: AchievementIcon;
  /** Unidade do progresso ("tarefas", "h"…), para a barra das bloqueadas. */
  unit: string;
}

export interface AchievementStatus extends AchievementDef {
  /** Dia em que foi desbloqueada; `null` se ainda não. */
  unlockedOn: string | null;
  current: number;
  target: number;
}

export interface AchievementContext {
  /** Dias de conclusão de cada tarefa, em ordem cronológica. */
  completedTaskDays: string[];
  highPriorityDays: string[];
  deepFocusDays: string[];
  focusTimeline: { day: string; seconds: number }[];
  earlyDays: string[];
  lateDays: string[];
  checkinDays: string[];
  bestHabitStreak: number;
  /** Primeiro dia em que algum hábito chegou a N dias seguidos. */
  habitStreakMilestones: Map<number, string>;
  questDays: string[];
  bestQuestStreak: number;
  questStreakMilestones: Map<number, string>;
  savingsMonthEnds: string[];
  budgetMonthEnds: string[];
  goalDays: string[];
}

type Evaluation = Pick<AchievementStatus, "unlockedOn" | "current" | "target">;

/** A N-ésima ocorrência de uma lista cronológica. */
function nth(days: string[], target: number): Evaluation {
  return { unlockedOn: days[target - 1] ?? null, current: Math.min(days.length, target), target };
}

function streak(best: number, milestones: Map<number, string>, target: number): Evaluation {
  return { unlockedOn: milestones.get(target) ?? null, current: Math.min(best, target), target };
}

function focusHours(timeline: { day: string; seconds: number }[], targetHours: number): Evaluation {
  const targetSeconds = targetHours * 3600;
  let total = 0;
  let unlockedOn: string | null = null;
  for (const entry of timeline) {
    total += entry.seconds;
    if (unlockedOn === null && total >= targetSeconds) unlockedOn = entry.day;
  }
  return { unlockedOn, current: Math.min(Math.floor(total / 3600), targetHours), target: targetHours };
}

const DEFINITIONS: (AchievementDef & { evaluate: (ctx: AchievementContext) => Evaluation })[] = [
  {
    id: "primeiro-passo",
    title: "Primeiro passo",
    description: "Concluir a primeira tarefa.",
    icon: "footprints",
    unit: "tarefa",
    evaluate: (ctx) => nth(ctx.completedTaskDays, 1),
  },
  {
    id: "centena",
    title: "Centena",
    description: "Concluir 100 tarefas.",
    icon: "list-checks",
    unit: "tarefas",
    evaluate: (ctx) => nth(ctx.completedTaskDays, 100),
  },
  {
    id: "mil-orbitas",
    title: "Mil órbitas",
    description: "Concluir 1.000 tarefas.",
    icon: "orbit",
    unit: "tarefas",
    evaluate: (ctx) => nth(ctx.completedTaskDays, 1000),
  },
  {
    id: "linha-de-frente",
    title: "Linha de frente",
    description: "Concluir 25 tarefas de prioridade alta.",
    icon: "flag",
    unit: "tarefas",
    evaluate: (ctx) => nth(ctx.highPriorityDays, 25),
  },
  {
    id: "mergulho-profundo",
    title: "Mergulho profundo",
    description: "Concluir uma tarefa com 2h de foco.",
    icon: "waves",
    unit: "tarefa",
    evaluate: (ctx) => nth(ctx.deepFocusDays, 1),
  },
  {
    id: "mestre-do-foco",
    title: "Mestre do foco",
    description: "Somar 50h de foco em tarefas concluídas.",
    icon: "timer",
    unit: "h",
    evaluate: (ctx) => focusHours(ctx.focusTimeline, 50),
  },
  {
    id: "ritual-iniciado",
    title: "Ritual iniciado",
    description: "Fazer o primeiro check-in de um hábito.",
    icon: "sprout",
    unit: "check-in",
    evaluate: (ctx) => nth(ctx.checkinDays, 1),
  },
  {
    id: "constancia",
    title: "Constância",
    description: "Somar 500 check-ins de hábitos.",
    icon: "repeat",
    unit: "check-ins",
    evaluate: (ctx) => nth(ctx.checkinDays, 500),
  },
  {
    id: "inquebravel",
    title: "Inquebrável",
    description: "Manter um hábito por 30 dias seguidos.",
    icon: "shield",
    unit: "dias",
    evaluate: (ctx) => streak(ctx.bestHabitStreak, ctx.habitStreakMilestones, 30),
  },
  {
    id: "orbita-estavel",
    title: "Órbita estável",
    description: "Manter um hábito por 66 dias seguidos, o tempo médio para ele se firmar.",
    icon: "infinity",
    unit: "dias",
    evaluate: (ctx) => streak(ctx.bestHabitStreak, ctx.habitStreakMilestones, 66),
  },
  {
    id: "missao-cumprida",
    title: "Missão cumprida",
    description: "Cumprir a primeira missão diária.",
    icon: "swords",
    unit: "missão",
    evaluate: (ctx) => nth(ctx.questDays, 1),
  },
  {
    id: "semana-perfeita",
    title: "Semana perfeita",
    description: "Cumprir 7 missões diárias seguidas.",
    icon: "calendar-check",
    unit: "seguidas",
    evaluate: (ctx) => streak(ctx.bestQuestStreak, ctx.questStreakMilestones, 7),
  },
  {
    id: "mes-perfeito",
    title: "Mês perfeito",
    description: "Cumprir 30 missões diárias seguidas.",
    icon: "crown",
    unit: "seguidas",
    evaluate: (ctx) => streak(ctx.bestQuestStreak, ctx.questStreakMilestones, 30),
  },
  {
    id: "madrugador",
    title: "Madrugador",
    description: "Concluir 20 tarefas entre 4h e 8h da manhã.",
    icon: "sunrise",
    unit: "tarefas",
    evaluate: (ctx) => nth(ctx.earlyDays, 20),
  },
  {
    id: "coruja",
    title: "Coruja",
    description: "Concluir 20 tarefas depois das 23h.",
    icon: "moon",
    unit: "tarefas",
    evaluate: (ctx) => nth(ctx.lateDays, 20),
  },
  {
    id: "mes-no-azul",
    title: "Mês no azul",
    description: "Fechar um mês guardando 20% ou mais da receita.",
    icon: "piggy-bank",
    unit: "mês",
    evaluate: (ctx) => nth(ctx.savingsMonthEnds, 1),
  },
  {
    id: "redea-curta",
    title: "Rédea curta",
    description: "Fechar um mês com todos os tetos de gasto respeitados.",
    icon: "gauge",
    unit: "mês",
    evaluate: (ctx) => nth(ctx.budgetMonthEnds, 1),
  },
  {
    id: "cofre-cheio",
    title: "Cofre cheio",
    description: "Concluir uma meta de economia.",
    icon: "vault",
    unit: "meta",
    evaluate: (ctx) => nth(ctx.goalDays, 1),
  },
];

export function evaluateAchievements(ctx: AchievementContext): AchievementStatus[] {
  return DEFINITIONS.map(({ evaluate, ...def }) => ({ ...def, ...evaluate(ctx) }));
}
