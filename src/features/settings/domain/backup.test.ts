import { describe, expect, it } from "vitest";
import { parseOrbitBackup } from "./backup";

const validBackup = {
  version: 1,
  exportedAt: "2026-10-16T12:00:00.000Z",
  tasks: [],
  taskCategories: [{ id: "c1", name: "Estudos", color: "#844DFE", icon: "📚" }],
  transactions: [],
  financeCategories: [
    { id: "f1", name: "Moradia", type: "expense", color: "#ef4444", icon: "🏠" },
  ],
  habits: [],
  habitCheckins: [],
  profile: { id: "owner", name: "Psy", photo: null, bio: null },
};

describe("parseOrbitBackup", () => {
  it("accepts a valid v1 backup", () => {
    expect(parseOrbitBackup(validBackup).profile.name).toBe("Psy");
  });

  it("defaults missing habits arrays for older backups", () => {
    const { habits, habitCheckins, ...legacy } = validBackup;
    void habits;
    void habitCheckins;
    const parsed = parseOrbitBackup(legacy);
    expect(parsed.habits).toEqual([]);
    expect(parsed.habitCheckins).toEqual([]);
  });

  it("keeps fixed entries and defaults them for older backups", () => {
    const recurring = {
      id: "r1",
      description: "Aluguel",
      amountCents: 150000,
      type: "expense",
      categoryId: "f1",
      paymentMethod: "boleto",
      dayOfMonth: 10,
      startMonth: "2026-01",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    expect(parseOrbitBackup({ ...validBackup, recurringTransactions: [recurring] }).recurringTransactions).toHaveLength(1);
    expect(parseOrbitBackup(validBackup).recurringTransactions).toEqual([]);
  });

  it("keeps savings goals and defaults them for older backups", () => {
    const goal = {
      id: "g1",
      name: "Viagem",
      icon: "✈️",
      color: "#0ea5e9",
      targetCents: 600000,
      savedCents: 120000,
      deadline: "2027-07-01",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    expect(parseOrbitBackup({ ...validBackup, savingsGoals: [goal] }).savingsGoals).toEqual([goal]);
    expect(parseOrbitBackup(validBackup).savingsGoals).toEqual([]);
  });

  it("rejects a fixed entry that ends before it starts", () => {
    const recurring = {
      id: "r1",
      description: "Curso",
      amountCents: 1000,
      type: "expense",
      categoryId: null,
      paymentMethod: "pix",
      dayOfMonth: 1,
      startMonth: "2026-05",
      endMonth: "2026-04",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    expect(() => parseOrbitBackup({ ...validBackup, recurringTransactions: [recurring] })).toThrow();
  });

  it("rejects missing categories", () => {
    expect(() =>
      parseOrbitBackup({ ...validBackup, taskCategories: [] })
    ).toThrow();
  });

  it("rejects wrong version", () => {
    expect(() => parseOrbitBackup({ ...validBackup, version: 2 })).toThrow();
  });
});
