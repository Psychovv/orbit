import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "../index";
import { savingsGoals } from "../schema";
import type { SavingsGoalsRepository } from "@/features/finance/data/finance.repository";
import { CreateSavingsGoalSchema, SavingsGoalSchema, type SavingsGoal } from "@/features/finance/domain/goals";
import { createId, nowIso } from "@/shared/lib/id";
import { omitUserId } from "./omit-user-id";

export class SavingsGoalNotFoundError extends Error {
  constructor(id: string) {
    super(`Savings goal ${id} not found`);
  }
}

export function toSavingsGoal(row: typeof savingsGoals.$inferSelect): SavingsGoal {
  const { deadline, ...rest } = omitUserId(row);
  return { ...rest, ...(deadline != null ? { deadline } : {}) };
}

export function createServerSavingsGoalsRepository(userId: string): SavingsGoalsRepository {
  const own = eq(savingsGoals.userId, userId);
  const byId = (id: string) => and(eq(savingsGoals.id, id), own);

  return {
    async list() {
      const rows = await db.select().from(savingsGoals).where(own);
      return rows.map(toSavingsGoal).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },

    async create(input) {
      const now = nowIso();
      const goal: SavingsGoal = { ...CreateSavingsGoalSchema.parse(input), id: createId(), createdAt: now, updatedAt: now };
      await db.insert(savingsGoals).values({ ...goal, userId, deadline: goal.deadline ?? null });
      return goal;
    },

    async update(id, patch) {
      const [current] = await db.select().from(savingsGoals).where(byId(id));
      if (!current) throw new SavingsGoalNotFoundError(id);
      const { deadline, ...rest } = patch;
      const next: Record<string, unknown> = { ...toSavingsGoal(current), ...rest, updatedAt: nowIso() };
      if (deadline === null) delete next.deadline;
      else if (deadline !== undefined) next.deadline = deadline;
      const updated = SavingsGoalSchema.parse(next);
      await db.update(savingsGoals).set({ ...updated, deadline: updated.deadline ?? null }).where(byId(id));
      return updated;
    },

    async remove(id) {
      await db.delete(savingsGoals).where(byId(id));
    },
  };
}
