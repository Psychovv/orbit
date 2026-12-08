import type { FinanceCategory, Transaction } from "@/features/finance/domain/finance.schema";
import type { SavingsGoal } from "@/features/finance/domain/goals";
import { affectsBalance, computeBudgetUsage, computeMonthlyMetrics } from "@/features/finance/domain/metrics";
import type { Habit, HabitCheckin } from "@/features/habits/domain/habit.schema";
import { habitStartDate, isCheckinComplete, isHabitScheduledOn } from "@/features/habits/domain/habit.streak";
import type { Task } from "@/features/tasks/domain/task.schema";
import { groupByDate, isCompleted } from "@/features/tasks/domain/task.selectors";
import {
  addDays,
  addMonths,
  formatDateKey,
  formatShortMonth,
  getStartOfWeek,
  parseDateKey,
  parseYearMonthKey,
  todayKey,
} from "@/shared/lib/date-utils";
import { evaluateAchievements, type AchievementContext, type AchievementStatus } from "./achievements";
import { levelProgress, type LevelProgress } from "./levels";
import { nextRank, rankForLevel, type Rank } from "./ranks";
import { XP_RULES, XP_SOURCES, type XpSource } from "./rules";

export interface JourneyInput {
  tasks: Task[];
  /** Todos os hábitos, inclusive arquivados: o XP do passado continua valendo. */
  habits: Habit[];
  checkins: HabitCheckin[];
  transactions: Transaction[];
  financeCategories: FinanceCategory[];
  goals: SavingsGoal[];
}

/** Um ganho de XP. O id é estável: o mesmo feito gera sempre o mesmo id. */
export interface XpEvent {
  id: string;
  /** Dia (YYYY-MM-DD) em que o XP foi ganho. */
  date: string;
  source: XpSource;
  xp: number;
  label: string;
}

export interface QuestObjective {
  id: string;
  kind: "task" | "habit";
  label: string;
  done: boolean;
  task?: Task;
  habit?: Habit;
  checkin?: HabitCheckin;
}

export interface DailyQuest {
  date: string;
  objectives: QuestObjective[];
  doneCount: number;
  /** Tarefas de ontem ainda pendentes: enquanto existirem, o bônus do dia fica bloqueado. */
  penalty: Task[];
  completed: boolean;
  rewardXp: number;
}

export interface JourneyStats {
  tasksCompleted: number;
  /** Foco registrado em todas as tarefas, concluídas ou não. */
  focusSeconds: number;
  checkins: number;
  questsCompleted: number;
  currentQuestStreak: number;
  bestQuestStreak: number;
  bestHabitStreak: number;
}

export interface Journey {
  totalXp: number;
  level: LevelProgress;
  rank: Rank;
  nextRank: Rank | null;
  /** Do mais recente ao mais antigo. */
  events: XpEvent[];
  bySource: Record<XpSource, number>;
  todayXp: number;
  stats: JourneyStats;
  achievements: AchievementStatus[];
  quest: DailyQuest;
}

const localDay = (iso: string) => formatDateKey(new Date(iso));
const localHour = (iso: string) => new Date(iso).getHours();
const checkinKey = (habitId: string, date: string) => `${habitId}|${date}`;
const nextDay = (day: string) => formatDateKey(addDays(parseDateKey(day), 1));
const previousDay = (day: string) => formatDateKey(addDays(parseDateKey(day), -1));

function monthEnd(monthKey: string): string {
  return formatDateKey(addDays(addMonths(parseYearMonthKey(monthKey), 1), -1));
}

/** Guarda o primeiro dia (o menor) em que um marco foi atingido. */
function recordMilestone(map: Map<number, string>, value: number, day: string) {
  const current = map.get(value);
  if (!current || day < current) map.set(value, day);
}

const STREAK_MILESTONES = [7, 30, 66];

interface HabitPassResult {
  events: XpEvent[];
  checkinDays: string[];
  bestRun: number;
  milestones: Map<number, string>;
}

/** XP de hábitos: check-ins concluídos, com bônus de sequência (diários) ou de meta semanal. */
function habitPass(habits: Habit[], checkins: HabitCheckin[], today: string): HabitPassResult {
  const byHabit = new Map<string, HabitCheckin[]>();
  for (const c of checkins) {
    const list = byHabit.get(c.habitId);
    if (list) list.push(c);
    else byHabit.set(c.habitId, [c]);
  }

  const events: XpEvent[] = [];
  const checkinDays: string[] = [];
  const milestones = new Map<number, string>();
  let bestRun = 0;

  for (const habit of habits) {
    const own = byHabit.get(habit.id);
    if (!own?.length) continue;

    const start = habitStartDate(habit);
    const archivedDay = habit.archivedAt ? localDay(habit.archivedAt) : null;
    const end = archivedDay && archivedDay < today ? archivedDay : today;
    if (end < start) continue;
    const schedule: Habit = { ...habit, archivedAt: null };

    if (habit.frequencyType === "weekly_target") {
      const target = habit.weeklyTargetCount ?? 1;
      const perWeek = new Map<string, number>();
      const done = own
        .filter((c) => c.date >= start && c.date <= end && isCheckinComplete(habit, c))
        .sort((a, b) => a.date.localeCompare(b.date));
      for (const c of done) {
        checkinDays.push(c.date);
        events.push({ id: `habit:${habit.id}:${c.date}`, date: c.date, source: "habit", xp: XP_RULES.habitBase, label: habit.name });
        const week = formatDateKey(getStartOfWeek(parseDateKey(c.date)));
        const count = (perWeek.get(week) ?? 0) + 1;
        perWeek.set(week, count);
        if (count === target) {
          events.push({
            id: `habit-week:${habit.id}:${week}`,
            date: c.date,
            source: "habit",
            xp: XP_RULES.weeklyTargetBonus,
            label: `Meta semanal: ${habit.name}`,
          });
        }
      }
      continue;
    }

    const byDate = new Map(own.map((c) => [c.date, c]));
    let run = 0;
    for (let day = start; day <= end; day = nextDay(day)) {
      if (!isHabitScheduledOn(schedule, day)) continue;
      if (isCheckinComplete(habit, byDate.get(day))) {
        run += 1;
        if (run > bestRun) bestRun = run;
        for (const m of STREAK_MILESTONES) if (run === m) recordMilestone(milestones, m, day);
        checkinDays.push(day);
        events.push({
          id: `habit:${habit.id}:${day}`,
          date: day,
          source: "habit",
          xp: XP_RULES.habitBase + Math.min(run - 1, XP_RULES.habitStreakBonusMax),
          label: run > 1 ? `${habit.name} · ${run} seguidos` : habit.name,
        });
      } else if (day < today) {
        run = 0;
      }
    }
  }

  checkinDays.sort();
  return { events, checkinDays, bestRun, milestones };
}

interface TaskPassResult {
  events: XpEvent[];
  completedDays: string[];
  highPriorityDays: string[];
  deepFocusDays: string[];
  focusTimeline: { day: string; seconds: number }[];
  earlyDays: string[];
  lateDays: string[];
}

/** XP de tarefas concluídas (com checklist) e do foco registrado nelas. */
function taskPass(tasks: Task[], today: string): TaskPassResult {
  const completed = tasks
    .filter((t): t is Task & { completedAt: string } => Boolean(t.completedAt))
    .map((task) => ({ task, day: localDay(task.completedAt) }))
    .filter(({ day }) => day <= today)
    .sort((a, b) => a.task.completedAt.localeCompare(b.task.completedAt));

  const perDay = new Map<string, number>();
  const result: TaskPassResult = {
    events: [],
    completedDays: [],
    highPriorityDays: [],
    deepFocusDays: [],
    focusTimeline: [],
    earlyDays: [],
    lateDays: [],
  };

  for (const { task, day } of completed) {
    const index = perDay.get(day) ?? 0;
    perDay.set(day, index + 1);
    const factor = index < XP_RULES.fullXpTasksPerDay ? 1 : XP_RULES.extraTaskFactor;
    const checklistDone = (task.checklist ?? []).filter((item) => item.done).length;
    const base =
      XP_RULES.taskBase * XP_RULES.priorityMultiplier[task.priority] +
      Math.min(checklistDone * XP_RULES.checklistItem, XP_RULES.checklistMax);
    result.events.push({
      id: `task:${task.id}`,
      date: day,
      source: "task",
      xp: Math.max(1, Math.round(base * factor)),
      label: task.title,
    });

    const focusXp = Math.floor(Math.min(task.focusSeconds, XP_RULES.focusMaxSeconds) / XP_RULES.focusSecondsPerXp);
    if (focusXp > 0) {
      result.events.push({
        id: `focus:${task.id}`,
        date: day,
        source: "focus",
        xp: focusXp,
        label: `Foco: ${task.title} (${Math.round(task.focusSeconds / 60)} min)`,
      });
    }

    result.completedDays.push(day);
    if (task.priority === "alta") result.highPriorityDays.push(day);
    if (task.focusSeconds >= XP_RULES.focusMaxSeconds) result.deepFocusDays.push(day);
    if (task.focusSeconds > 0) result.focusTimeline.push({ day, seconds: task.focusSeconds });
    const hour = localHour(task.completedAt);
    if (hour >= 4 && hour < 8) result.earlyDays.push(day);
    if (hour >= 23 || hour < 4) result.lateDays.push(day);
  }

  return result;
}

/** O hábito contava para a missão do dia? Arquivado deixa de contar no dia em que foi arquivado. */
function countsForQuest(habit: Habit, schedule: Habit, day: string): boolean {
  if (habit.archivedAt && day >= localDay(habit.archivedAt)) return false;
  return isHabitScheduledOn(schedule, day);
}

interface QuestPassResult {
  events: XpEvent[];
  questDays: string[];
  currentStreak: number;
  bestStreak: number;
  milestones: Map<number, string>;
}

/**
 * Missão diária: tudo do dia concluído (tarefas com a data do dia e hábitos agendados) e
 * nenhuma tarefa de ontem pendente. Dias sem nada agendado não contam nem quebram a sequência.
 */
function questPass(
  tasksByDate: Map<string, Task[]>,
  habits: Habit[],
  checkinMap: Map<string, HabitCheckin>,
  today: string
): QuestPassResult {
  const schedules = habits.map((habit) => ({ habit, schedule: { ...habit, archivedAt: null } }));
  let first = today;
  for (const date of tasksByDate.keys()) if (date < first) first = date;
  for (const { habit } of schedules) {
    const start = habitStartDate(habit);
    if (start < first) first = start;
  }

  const result: QuestPassResult = { events: [], questDays: [], currentStreak: 0, bestStreak: 0, milestones: new Map() };
  let run = 0;

  for (let day = first; day <= today; day = nextDay(day)) {
    const dayTasks = tasksByDate.get(day) ?? [];
    const dayHabits = schedules.filter(({ habit, schedule }) => countsForQuest(habit, schedule, day));
    if (dayTasks.length + dayHabits.length === 0) continue;

    const allDone =
      dayTasks.every(isCompleted) &&
      dayHabits.every(({ habit }) => isCheckinComplete(habit, checkinMap.get(checkinKey(habit.id, day))));
    const penalty = (tasksByDate.get(previousDay(day)) ?? []).some((t) => !isCompleted(t));

    if (allDone && !penalty) {
      run += 1;
      if (run > result.bestStreak) result.bestStreak = run;
      for (const m of STREAK_MILESTONES) if (run === m) recordMilestone(result.milestones, m, day);
      result.questDays.push(day);
      result.events.push({ id: `daily:${day}`, date: day, source: "daily", xp: XP_RULES.dailyQuest, label: "Missão diária cumprida" });
    } else if (day < today) {
      run = 0;
    }
  }

  result.currentStreak = run;
  return result;
}

interface FinancePassResult {
  events: XpEvent[];
  savingsMonthEnds: string[];
  budgetMonthEnds: string[];
  goalDays: string[];
}

/** XP de finanças: meses já fechados (economia e tetos) e metas de economia concluídas. */
function financePass(
  transactions: Transaction[],
  categories: FinanceCategory[],
  goals: SavingsGoal[],
  today: string
): FinancePassResult {
  const currentMonth = today.slice(0, 7);
  const byMonth = new Map<string, Transaction[]>();
  for (const tx of transactions) {
    const key = tx.date.slice(0, 7);
    if (key >= currentMonth) continue;
    const list = byMonth.get(key);
    if (list) list.push(tx);
    else byMonth.set(key, [tx]);
  }

  const result: FinancePassResult = { events: [], savingsMonthEnds: [], budgetMonthEnds: [], goalDays: [] };

  for (const [month, txs] of [...byMonth.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    if (!txs.some(affectsBalance)) continue;
    const end = monthEnd(month);
    const label = formatShortMonth(month);
    const metrics = computeMonthlyMetrics(txs);

    if (metrics.savingsRate !== null && metrics.savingsRate >= XP_RULES.monthSavingsMinRate) {
      result.events.push({
        id: `fin-save:${month}`,
        date: end,
        source: "finance",
        xp: XP_RULES.monthSavings,
        label: `${label}: ${Math.round(metrics.savingsRate)}% da receita guardados`,
      });
    }
    if (metrics.savingsRate !== null && metrics.savingsRate >= 20) result.savingsMonthEnds.push(end);

    const budget = computeBudgetUsage(categories, txs).items;
    for (const item of budget) {
      if (item.isOver) continue;
      result.events.push({
        id: `fin-budget:${month}:${item.category.id}`,
        date: end,
        source: "finance",
        xp: XP_RULES.categoryWithinBudget,
        label: `${label}: ${item.category.name} dentro do teto`,
      });
    }
    if (budget.length > 0 && budget.every((item) => !item.isOver)) result.budgetMonthEnds.push(end);
  }

  for (const goal of goals) {
    if (goal.savedCents < goal.targetCents) continue;
    const day = localDay(goal.updatedAt);
    const date = day > today ? today : day;
    result.goalDays.push(date);
    result.events.push({ id: `goal:${goal.id}`, date, source: "finance", xp: XP_RULES.goalReached, label: `Meta concluída: ${goal.name}` });
  }
  result.goalDays.sort();

  return result;
}

function buildDailyQuest(
  tasksByDate: Map<string, Task[]>,
  habits: Habit[],
  checkinMap: Map<string, HabitCheckin>,
  today: string
): DailyQuest {
  const tasks = [...(tasksByDate.get(today) ?? [])].sort((a, b) => (a.time ?? "99:99").localeCompare(b.time ?? "99:99"));
  const todayHabits = habits.filter((h) => !h.archivedAt && isHabitScheduledOn(h, today));

  const objectives: QuestObjective[] = [
    ...todayHabits.map((habit): QuestObjective => {
      const checkin = checkinMap.get(checkinKey(habit.id, today));
      return { id: `habit:${habit.id}`, kind: "habit", label: habit.name, done: isCheckinComplete(habit, checkin), habit, checkin };
    }),
    ...tasks.map((task): QuestObjective => ({ id: `task:${task.id}`, kind: "task", label: task.title, done: isCompleted(task), task })),
  ];
  const penalty = (tasksByDate.get(previousDay(today)) ?? []).filter((t) => !isCompleted(t));
  const doneCount = objectives.filter((o) => o.done).length;

  return {
    date: today,
    objectives,
    doneCount,
    penalty,
    completed: objectives.length > 0 && doneCount === objectives.length && penalty.length === 0,
    rewardXp: XP_RULES.dailyQuest,
  };
}

/** Monta a Jornada inteira a partir dos dados dos módulos. Função pura: o mesmo histórico dá sempre o mesmo XP. */
export function buildJourney(input: JourneyInput, today = todayKey()): Journey {
  const checkinMap = new Map(input.checkins.map((c) => [checkinKey(c.habitId, c.date), c]));
  const tasksByDate = groupByDate(input.tasks);

  const tasks = taskPass(input.tasks, today);
  const habits = habitPass(input.habits, input.checkins, today);
  const quests = questPass(tasksByDate, input.habits, checkinMap, today);
  const finance = financePass(input.transactions, input.financeCategories, input.goals, today);

  const events = [...tasks.events, ...habits.events, ...quests.events, ...finance.events].sort(
    (a, b) => b.date.localeCompare(a.date) || b.xp - a.xp
  );

  const bySource = Object.fromEntries(XP_SOURCES.map((s) => [s, 0])) as Record<XpSource, number>;
  let totalXp = 0;
  let todayXp = 0;
  for (const event of events) {
    bySource[event.source] += event.xp;
    totalXp += event.xp;
    if (event.date === today) todayXp += event.xp;
  }

  const level = levelProgress(totalXp);
  const rank = rankForLevel(level.level);

  const stats: JourneyStats = {
    tasksCompleted: tasks.completedDays.length,
    focusSeconds: input.tasks.reduce((sum, t) => sum + t.focusSeconds, 0),
    checkins: habits.checkinDays.length,
    questsCompleted: quests.questDays.length,
    currentQuestStreak: quests.currentStreak,
    bestQuestStreak: quests.bestStreak,
    bestHabitStreak: habits.bestRun,
  };

  const achievementContext: AchievementContext = {
    completedTaskDays: tasks.completedDays,
    highPriorityDays: tasks.highPriorityDays,
    deepFocusDays: tasks.deepFocusDays,
    focusTimeline: tasks.focusTimeline,
    earlyDays: tasks.earlyDays,
    lateDays: tasks.lateDays,
    checkinDays: habits.checkinDays,
    bestHabitStreak: habits.bestRun,
    habitStreakMilestones: habits.milestones,
    questDays: quests.questDays,
    bestQuestStreak: quests.bestStreak,
    questStreakMilestones: quests.milestones,
    savingsMonthEnds: finance.savingsMonthEnds,
    budgetMonthEnds: finance.budgetMonthEnds,
    goalDays: finance.goalDays,
  };

  return {
    totalXp,
    level,
    rank,
    nextRank: nextRank(rank.id),
    events,
    bySource,
    todayXp,
    stats,
    achievements: evaluateAchievements(achievementContext),
    quest: buildDailyQuest(tasksByDate, input.habits, checkinMap, today),
  };
}
