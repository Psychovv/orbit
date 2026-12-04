import { describe, expect, it } from "vitest";
import { applyGoalDeposit, CreateSavingsGoalSchema, goalProgress, monthsBetween, type SavingsGoal } from "./goals";

const goal = (over: Partial<SavingsGoal> = {}): SavingsGoal => ({
  id: "g1",
  name: "Viagem",
  icon: "✈️",
  color: "#844DFE",
  targetCents: 300_000,
  savedCents: 0,
  createdAt: "2026-01-01T12:00:00.000Z",
  updatedAt: "2026-01-01T12:00:00.000Z",
  ...over,
});

describe("monthsBetween", () => {
  it("conta os dois meses das pontas", () => {
    expect(monthsBetween("2026-12-04", "2026-12-20")).toBe(1);
    expect(monthsBetween("2026-12-04", "2027-07-01")).toBe(8);
    expect(monthsBetween("2026-12-04", "2026-11-30")).toBe(0);
  });
});

describe("goalProgress", () => {
  it("concluída quando o guardado alcança a meta", () => {
    expect(goalProgress(goal({ savedCents: 350_000 }), "2026-06-01")).toMatchObject({
      percent: 100,
      remainingCents: 0,
      status: "done",
    });
  });

  it("sem prazo só mostra o progresso", () => {
    expect(goalProgress(goal({ savedCents: 75_000 }), "2026-06-01")).toMatchObject({
      percent: 25,
      monthlyNeededCents: null,
      status: "no_deadline",
    });
  });

  it("calcula quanto guardar por mês até o prazo", () => {
    const p = goalProgress(goal({ savedCents: 100_000, deadline: "2026-12-31" }), "2026-09-15");
    // Faltam 2.000,00 em 4 meses (set, out, nov, dez).
    expect(p.monthsLeft).toBe(4);
    expect(p.monthlyNeededCents).toBe(50_000);
  });

  it("no ritmo ou atrasada pela fração do tempo", () => {
    // Metade do ano passou: precisa de ~metade guardada.
    expect(goalProgress(goal({ savedCents: 160_000, deadline: "2026-12-31" }), "2026-07-01").status).toBe("on_track");
    expect(goalProgress(goal({ savedCents: 50_000, deadline: "2026-12-31" }), "2026-07-01").status).toBe("behind");
  });

  it("prazo vencido pede o restante de uma vez", () => {
    expect(goalProgress(goal({ savedCents: 100_000, deadline: "2026-03-01" }), "2026-04-01")).toMatchObject({
      status: "overdue",
      monthlyNeededCents: 200_000,
    });
  });
});

describe("applyGoalDeposit", () => {
  it("soma, retira e não fica negativo", () => {
    expect(applyGoalDeposit(goal({ savedCents: 1000 }), 500)).toBe(1500);
    expect(applyGoalDeposit(goal({ savedCents: 1000 }), -400)).toBe(600);
    expect(applyGoalDeposit(goal({ savedCents: 1000 }), -5000)).toBe(0);
  });
});

describe("CreateSavingsGoalSchema", () => {
  it("começa com zero guardado", () => {
    const parsed = CreateSavingsGoalSchema.parse({ name: "Reserva", icon: "🛟", color: "#22c55e", targetCents: 1_000_000 });
    expect(parsed.savedCents).toBe(0);
  });
});
