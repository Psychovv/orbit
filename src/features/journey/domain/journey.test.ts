import { describe, expect, it } from "vitest";
import type { FinanceCategory, Transaction } from "@/features/finance/domain/finance.schema";
import type { SavingsGoal } from "@/features/finance/domain/goals";
import type { Habit, HabitCheckin } from "@/features/habits/domain/habit.schema";
import type { Task } from "@/features/tasks/domain/task.schema";
import { buildJourney, type JourneyInput } from "./journey";

// Terça-feira.
const TODAY = "2026-12-08";

/** ISO de um horário local, para o teste não depender do fuso da máquina. */
const at = (day: string, hour = 12, minute = 0) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d, hour, minute).toISOString();
};

const task = (id: string, overrides: Partial<Task> = {}): Task => ({
  id,
  title: id,
  date: TODAY,
  categoryId: null,
  priority: "media",
  completedAt: null,
  focusSeconds: 0,
  focusStartedAt: null,
  createdAt: at("2026-11-01"),
  updatedAt: at("2026-11-01"),
  ...overrides,
});

const done = (id: string, day: string, overrides: Partial<Task> = {}) =>
  task(id, { date: day, completedAt: at(day), ...overrides });

const habit = (id: string, overrides: Partial<Habit> = {}): Habit => ({
  id,
  name: id,
  icon: "💧",
  color: "#3b82f6",
  period: "anytime",
  type: "boolean",
  frequencyType: "daily",
  archivedAt: null,
  createdAt: at("2026-12-01", 8),
  updatedAt: at("2026-12-01", 8),
  ...overrides,
});

const checkin = (habitId: string, date: string, completed = true): HabitCheckin => ({
  id: `${habitId}-${date}`,
  habitId,
  date,
  completed,
  createdAt: at(date),
});

const days = (from: string, count: number) =>
  Array.from({ length: count }, (_, i) => {
    const [y, m, d] = from.split("-").map(Number);
    const date = new Date(y, m - 1, d + i);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  });

const tx = (id: string, date: string, amountCents: number, type: Transaction["type"], categoryId: string | null = null): Transaction => ({
  id,
  description: id,
  amountCents,
  type,
  categoryId,
  date,
  paymentMethod: "pix",
  createdAt: at(date),
  updatedAt: at(date),
});

const category = (id: string, monthlyBudgetCents?: number): FinanceCategory => ({
  id,
  name: id,
  type: "expense",
  color: "#22c55e",
  icon: "🛒",
  ...(monthlyBudgetCents ? { monthlyBudgetCents } : {}),
});

const goal = (id: string, savedCents: number, targetCents = 100_000, updatedDay = "2026-11-20"): SavingsGoal => ({
  id,
  name: id,
  icon: "🎯",
  color: "#844DFE",
  targetCents,
  savedCents,
  createdAt: at("2026-10-01"),
  updatedAt: at(updatedDay),
});

const empty: JourneyInput = { tasks: [], habits: [], checkins: [], transactions: [], financeCategories: [], goals: [] };
const build = (partial: Partial<JourneyInput>) => buildJourney({ ...empty, ...partial }, TODAY);

describe("buildJourney — início", () => {
  it("começa no nível 1, Poeira Estelar, sem XP", () => {
    const journey = build({});
    expect(journey.totalXp).toBe(0);
    expect(journey.level.level).toBe(1);
    expect(journey.rank.id).toBe("poeira");
    expect(journey.nextRank?.id).toBe("asteroide");
    expect(journey.events).toEqual([]);
    expect(journey.quest).toMatchObject({ objectives: [], completed: false, penalty: [] });
  });
});

describe("buildJourney — tarefas", () => {
  it("dá XP por prioridade só para tarefas concluídas", () => {
    const journey = build({
      tasks: [
        done("baixa", "2026-12-01", { priority: "baixa" }),
        done("media", "2026-12-01", { priority: "media" }),
        done("alta", "2026-12-01", { priority: "alta" }),
        task("pendente", { date: "2026-12-01" }),
      ],
    });
    const xpOf = (id: string) => journey.events.find((e) => e.id === `task:${id}`)?.xp;
    expect(xpOf("baixa")).toBe(10);
    expect(xpOf("media")).toBe(15);
    expect(xpOf("alta")).toBe(20);
    expect(xpOf("pendente")).toBeUndefined();
    expect(journey.stats.tasksCompleted).toBe(3);
  });

  it("soma o checklist marcado com teto e o foco com teto de 2h", () => {
    const checklist = Array.from({ length: 8 }, (_, i) => ({ id: `i${i}`, text: `item ${i}`, done: i < 7 }));
    const journey = build({
      tasks: [
        done("com-checklist", "2026-12-01", { priority: "baixa", checklist }),
        done("foco", "2026-12-01", { priority: "baixa", focusSeconds: 25 * 60 }),
        done("foco-longo", "2026-12-01", { priority: "baixa", focusSeconds: 3 * 3600 }),
        task("foco-pendente", { date: "2026-12-01", focusSeconds: 3600 }),
      ],
    });
    const xpOf = (id: string) => journey.events.find((e) => e.id === id)?.xp;
    expect(xpOf("task:com-checklist")).toBe(20);
    expect(xpOf("focus:foco")).toBe(5);
    expect(xpOf("focus:foco-longo")).toBe(24);
    expect(xpOf("focus:foco-pendente")).toBeUndefined();
    expect(journey.stats.focusSeconds).toBe(25 * 60 + 3 * 3600 + 3600);
  });

  it("reduz o XP depois da décima tarefa do dia", () => {
    const tasks = Array.from({ length: 12 }, (_, i) =>
      task(`t${i}`, { date: "2026-12-01", completedAt: at("2026-12-01", 9, i) })
    );
    const journey = build({ tasks });
    expect(journey.events.find((e) => e.id === "task:t9")?.xp).toBe(15);
    expect(journey.events.find((e) => e.id === "task:t10")?.xp).toBe(3);
    expect(journey.bySource.task).toBe(10 * 15 + 2 * 3);
  });

  it("conta o XP no dia em que a tarefa foi concluída", () => {
    const journey = build({ tasks: [task("atrasada", { date: "2026-12-01", completedAt: at(TODAY, 10) })] });
    expect(journey.events.find((e) => e.id === "task:atrasada")?.date).toBe(TODAY);
    expect(journey.todayXp).toBe(15);
  });
});

describe("buildJourney — hábitos", () => {
  it("dá bônus de sequência e zera quando um dia agendado passa sem check-in", () => {
    const journey = build({
      habits: [habit("agua")],
      checkins: [...days("2026-12-01", 5).map((d) => checkin("agua", d)), checkin("agua", "2026-12-07")],
    });
    const habitXp = journey.events.filter((e) => e.source === "habit").map((e) => [e.date, e.xp]);
    expect(habitXp.sort()).toEqual([
      ["2026-12-01", 15],
      ["2026-12-02", 16],
      ["2026-12-03", 17],
      ["2026-12-04", 18],
      ["2026-12-05", 19],
      ["2026-12-07", 15],
    ]);
    expect(journey.stats.bestHabitStreak).toBe(5);
    expect(journey.stats.checkins).toBe(6);
  });

  it("limita o bônus de sequência", () => {
    const journey = build({
      habits: [habit("agua", { createdAt: at("2026-11-01", 8) })],
      checkins: days("2026-11-01", 20).map((d) => checkin("agua", d)),
    });
    expect(journey.bySource.habit).toBe(20 * 15 + (0 + 15) * 8 + 15 * 4);
  });

  it("ignora check-ins fora dos dias agendados e não concluídos", () => {
    // 2026-12-07 é segunda; 2026-12-08, terça.
    const journey = build({
      habits: [habit("treino", { frequencyType: "specific_days", frequencyDays: [1] })],
      checkins: [checkin("treino", "2026-12-07"), checkin("treino", "2026-12-08"), checkin("treino", "2026-12-01", false)],
    });
    expect(journey.events.filter((e) => e.source === "habit").map((e) => e.date)).toEqual(["2026-12-07"]);
  });

  it("dá bônus quando a meta semanal é batida", () => {
    const journey = build({
      habits: [habit("corrida", { frequencyType: "weekly_target", weeklyTargetCount: 2, createdAt: at("2026-11-30", 8) })],
      checkins: [checkin("corrida", "2026-11-30"), checkin("corrida", "2026-12-02"), checkin("corrida", "2026-12-03")],
    });
    expect(journey.bySource.habit).toBe(3 * 15 + 30);
    expect(journey.events.find((e) => e.id === "habit-week:corrida:2026-11-30")?.date).toBe("2026-12-02");
  });

  it("mantém o XP de hábitos arquivados, mas tira eles da missão de hoje", () => {
    const journey = build({
      habits: [habit("antigo", { archivedAt: at("2026-12-05", 20) })],
      checkins: days("2026-12-01", 3).map((d) => checkin("antigo", d)),
    });
    expect(journey.bySource.habit).toBe(15 + 16 + 17);
    expect(journey.quest.objectives).toEqual([]);
  });
});

describe("buildJourney — missão diária", () => {
  it("dá o bônus no dia com tudo concluído", () => {
    const journey = build({
      tasks: [done("a", "2026-12-05")],
      habits: [habit("agua", { createdAt: at("2026-12-05", 8) })],
      checkins: [checkin("agua", "2026-12-05")],
    });
    expect(journey.events.find((e) => e.id === "daily:2026-12-05")?.xp).toBe(50);
    expect(journey.stats.questsCompleted).toBe(1);
  });

  it("não dá o bônus com um hábito agendado em aberto", () => {
    const journey = build({
      tasks: [done("a", "2026-12-06")],
      habits: [habit("agua", { createdAt: at("2026-12-06", 8) })],
    });
    expect(journey.events.some((e) => e.source === "daily")).toBe(false);
  });

  it("bloqueia o bônus de hoje enquanto houver tarefa de ontem pendente", () => {
    const pendingYesterday = task("ontem", { date: "2026-12-07" });
    const blocked = build({ tasks: [pendingYesterday, done("hoje", TODAY)] });
    expect(blocked.quest.penalty.map((t) => t.id)).toEqual(["ontem"]);
    expect(blocked.quest.completed).toBe(false);
    expect(blocked.events.some((e) => e.id === `daily:${TODAY}`)).toBe(false);

    // Trazida para hoje e concluída: a penalidade some e o bônus volta.
    const cleared = build({ tasks: [done("ontem", TODAY), done("hoje", TODAY)] });
    expect(cleared.quest.penalty).toEqual([]);
    expect(cleared.quest.completed).toBe(true);
    expect(cleared.events.some((e) => e.id === `daily:${TODAY}`)).toBe(true);
  });

  it("conta a sequência pulando dias vazios e zerando nos dias perdidos", () => {
    const journey = build({
      tasks: [
        done("a", "2026-12-01"),
        task("perdida", { date: "2026-12-02" }),
        done("b", "2026-12-04"),
        done("c", "2026-12-05"),
        // 06/12 vazio não quebra.
        done("d", "2026-12-07"),
        task("hoje-aberta", { date: TODAY }),
      ],
    });
    expect(journey.stats.bestQuestStreak).toBe(3);
    // Hoje ainda aberto não quebra a sequência de ontem.
    expect(journey.stats.currentQuestStreak).toBe(3);
  });

  it("monta os objetivos de hoje: hábitos primeiro, tarefas pelo horário", () => {
    const journey = build({
      tasks: [task("tarde", { time: "15:00" }), done("manha", TODAY, { time: "08:00" }), task("sem-hora")],
      habits: [habit("agua"), habit("arquivado", { archivedAt: at("2026-12-04") })],
      checkins: [checkin("agua", TODAY)],
    });
    expect(journey.quest.objectives.map((o) => [o.id, o.done])).toEqual([
      ["habit:agua", true],
      ["task:manha", true],
      ["task:tarde", false],
      ["task:sem-hora", false],
    ]);
    expect(journey.quest.doneCount).toBe(2);
    expect(journey.quest.completed).toBe(false);
  });
});

describe("buildJourney — finanças", () => {
  it("premia meses fechados com economia e tetos respeitados, nunca o mês corrente", () => {
    const journey = build({
      financeCategories: [category("mercado", 50_000), category("lazer", 10_000), category("sem-teto")],
      transactions: [
        tx("salario", "2026-11-05", 1_000_000, "income"),
        tx("feira", "2026-11-10", 30_000, "expense", "mercado"),
        tx("show", "2026-11-12", 20_000, "expense", "lazer"),
        tx("resto", "2026-11-15", 650_000, "expense", "sem-teto"),
        tx("salario-dez", "2026-12-05", 1_000_000, "income"),
      ],
    });
    const finance = journey.events.filter((e) => e.source === "finance").map((e) => [e.id, e.xp, e.date]);
    expect(finance.sort()).toEqual([
      ["fin-budget:2026-11:mercado", 20, "2026-11-30"],
      ["fin-save:2026-11", 100, "2026-11-30"],
    ]);
    const unlocked = (id: string) => journey.achievements.find((a) => a.id === id)?.unlockedOn;
    expect(unlocked("mes-no-azul")).toBe("2026-11-30");
    expect(unlocked("redea-curta")).toBeNull();
  });

  it("não premia economia abaixo do mínimo", () => {
    const journey = build({
      transactions: [tx("salario", "2026-10-05", 100_000, "income"), tx("gasto", "2026-10-10", 95_000, "expense")],
    });
    expect(journey.bySource.finance).toBe(0);
  });

  it("premia metas de economia concluídas", () => {
    const journey = build({ goals: [goal("viagem", 100_000), goal("carro", 10_000)] });
    expect(journey.events.filter((e) => e.source === "finance").map((e) => e.id)).toEqual(["goal:viagem"]);
    expect(journey.achievements.find((a) => a.id === "cofre-cheio")?.unlockedOn).toBe("2026-11-20");
  });
});

describe("buildJourney — nível e conquistas", () => {
  it("sobe de nível e de classe com o XP acumulado", () => {
    const four = build({ goals: ["a", "b", "c"].map((id) => goal(id, 100_000)) });
    expect(four.totalXp).toBe(600);
    expect(four.level.level).toBe(4);
    expect(four.rank.id).toBe("poeira");

    const five = build({ goals: ["a", "b", "c", "d"].map((id) => goal(id, 100_000)) });
    expect(five.level.level).toBe(5);
    expect(five.rank.id).toBe("asteroide");
  });

  it("registra o dia de cada conquista e o progresso das que faltam", () => {
    const journey = build({
      tasks: [
        done("cedo", "2026-12-01", { completedAt: at("2026-12-01", 6) }),
        done("tarde-da-noite", "2026-12-02", { completedAt: at("2026-12-02", 23, 30) }),
      ],
    });
    const find = (id: string) => journey.achievements.find((a) => a.id === id);
    expect(find("primeiro-passo")).toMatchObject({ unlockedOn: "2026-12-01", current: 1, target: 1 });
    expect(find("centena")).toMatchObject({ unlockedOn: null, current: 2, target: 100 });
    expect(find("madrugador")).toMatchObject({ current: 1, target: 20 });
    expect(find("coruja")).toMatchObject({ current: 1, target: 20 });
  });

  it("gera ids únicos para cada ganho de XP", () => {
    const journey = build({
      tasks: [done("a", "2026-12-05", { focusSeconds: 600 }), done("b", "2026-12-06")],
      habits: [habit("agua"), habit("corrida", { frequencyType: "weekly_target", weeklyTargetCount: 1 })],
      checkins: [...days("2026-12-01", 7).map((d) => checkin("agua", d)), checkin("corrida", "2026-12-03")],
      goals: [goal("g", 100_000)],
    });
    const ids = journey.events.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(journey.totalXp).toBe(journey.events.reduce((sum, e) => sum + e.xp, 0));
  });
});
