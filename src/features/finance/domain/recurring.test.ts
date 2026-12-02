import { describe, expect, it } from "vitest";
import type { RecurringTransaction } from "./finance.schema";
import {
  isActiveInMonth,
  occurrenceDate,
  pendingRecurringForMonth,
  recurringToTransactionInput,
  sumPendingRecurring,
} from "./recurring";

const rec = (partial: Partial<RecurringTransaction> & Pick<RecurringTransaction, "id">): RecurringTransaction => ({
  description: "Aluguel",
  amountCents: 150000,
  type: "expense",
  categoryId: null,
  paymentMethod: "boleto",
  dayOfMonth: 5,
  startMonth: "2026-01",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...partial,
});

describe("recurring transactions", () => {
  it("respects start and end months", () => {
    const r = rec({ id: "r", startMonth: "2026-03", endMonth: "2026-05" });
    expect(isActiveInMonth(r, "2026-02")).toBe(false);
    expect(isActiveInMonth(r, "2026-03")).toBe(true);
    expect(isActiveInMonth(r, "2026-05")).toBe(true);
    expect(isActiveInMonth(r, "2026-06")).toBe(false);
    expect(isActiveInMonth(rec({ id: "x" }), "2030-12")).toBe(true);
  });

  it("clamps the day to the end of shorter months", () => {
    expect(occurrenceDate({ dayOfMonth: 31 }, "2026-02")).toBe("2026-02-28");
    expect(occurrenceDate({ dayOfMonth: 31 }, "2028-02")).toBe("2028-02-29");
    expect(occurrenceDate({ dayOfMonth: 31 }, "2026-04")).toBe("2026-04-30");
    expect(occurrenceDate({ dayOfMonth: 7 }, "2026-12")).toBe("2026-12-07");
  });

  it("lists only fixed entries not yet launched in the month, by date", () => {
    const recurrings = [
      rec({ id: "aluguel", dayOfMonth: 10 }),
      rec({ id: "salario", description: "Salário", type: "income", amountCents: 500000, dayOfMonth: 5 }),
      rec({ id: "netflix", description: "Netflix", amountCents: 5590, dayOfMonth: 20 }),
    ];
    const transactions = [
      { recurringId: "netflix", date: "2026-12-18" },
      { recurringId: "aluguel", date: "2026-11-10" },
      { date: "2026-12-10" },
    ];
    const pending = pendingRecurringForMonth(recurrings, transactions, "2026-12");
    expect(pending.map((p) => [p.recurring.id, p.date])).toEqual([
      ["salario", "2026-12-05"],
      ["aluguel", "2026-12-10"],
    ]);
    expect(sumPendingRecurring(pending)).toEqual({ incomeCents: 500000, expenseCents: 150000 });
  });

  it("builds the transaction linked to its fixed entry", () => {
    const r = rec({ id: "aluguel", categoryId: "moradia" });
    expect(recurringToTransactionInput({ recurring: r, date: "2026-12-05" })).toEqual({
      description: "Aluguel",
      amountCents: 150000,
      type: "expense",
      categoryId: "moradia",
      paymentMethod: "boleto",
      date: "2026-12-05",
      recurringId: "aluguel",
    });
  });
});
