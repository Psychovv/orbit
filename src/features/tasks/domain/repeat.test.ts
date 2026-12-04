import { describe, expect, it } from "vitest";
import type { Task } from "./task.schema";
import { describeRepeat, nextOccurrenceInput, nextRepeatDate, stepRepeat } from "./repeat";

describe("task repeat", () => {
  it("steps daily, weekly and monthly", () => {
    expect(stepRepeat("daily", "2026-12-31")).toBe("2027-01-01");
    expect(stepRepeat("weekly", "2026-12-02")).toBe("2026-12-09");
    expect(stepRepeat("monthly", "2026-12-15")).toBe("2027-01-15");
  });

  it("clamps monthly repeats to shorter months", () => {
    expect(stepRepeat("monthly", "2027-01-31")).toBe("2027-02-28");
    expect(stepRepeat("monthly", "2028-01-31")).toBe("2028-02-29");
  });

  it("skips weekends for weekdays", () => {
    // 2026-12-04 é sexta.
    expect(stepRepeat("weekdays", "2026-12-04")).toBe("2026-12-07");
    expect(stepRepeat("weekdays", "2026-12-07")).toBe("2026-12-08");
    // Sábado vai para segunda.
    expect(stepRepeat("weekdays", "2026-12-05")).toBe("2026-12-07");
  });

  it("never lands in the past when completed late", () => {
    expect(nextRepeatDate("daily", "2026-11-20", "2026-12-02")).toBe("2026-12-02");
    // Segunda atrasada concluída na quarta: próxima segunda.
    expect(nextRepeatDate("weekly", "2026-11-30", "2026-12-02")).toBe("2026-12-07");
    expect(nextRepeatDate("daily", "2026-12-02", "2026-12-02")).toBe("2026-12-03");
  });

  it("describes the rule for the task's date", () => {
    expect(describeRepeat("weekly", "2026-12-02")).toBe("Toda quarta");
    expect(describeRepeat("weekly", "2026-12-06")).toBe("Todo domingo");
    expect(describeRepeat("monthly", "2026-12-05")).toBe("Todo dia 5");
    expect(describeRepeat("weekdays", "2026-12-05")).toBe("Dias úteis");
  });

  it("copies the task to the next date, without completion", () => {
    const task: Task = {
      id: "t1",
      title: "Academia",
      date: "2026-12-02",
      time: "07:00",
      categoryId: "rotina",
      priority: "alta",
      repeat: "weekdays",
      completedAt: "2026-12-02T10:00:00.000Z",
      focusSeconds: 1200,
      focusStartedAt: null,
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-02T10:00:00.000Z",
    };
    expect(nextOccurrenceInput(task, "2026-12-02")).toEqual({
      title: "Academia",
      description: undefined,
      date: "2026-12-03",
      time: "07:00",
      categoryId: "rotina",
      priority: "alta",
      repeat: "weekdays",
    });
    expect(nextOccurrenceInput({ ...task, repeat: undefined }, "2026-12-02")).toBeNull();
  });

  it("carries the checklist to the next occurrence, unchecked", () => {
    const task: Task = {
      id: "t2",
      title: "Treino",
      date: "2026-12-02",
      categoryId: null,
      priority: "media",
      repeat: "daily",
      completedAt: "2026-12-02T10:00:00.000Z",
      focusSeconds: 0,
      focusStartedAt: null,
      checklist: [{ id: "x", text: "Alongar", done: true }],
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-02T10:00:00.000Z",
    };
    const next = nextOccurrenceInput(task, "2026-12-02");
    expect(next?.checklist).toEqual([{ id: expect.any(String), text: "Alongar", done: false }]);
  });
});
