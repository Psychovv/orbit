import { describe, expect, it } from "vitest";
import { CreateTaskCategorySchema } from "@/features/tasks/domain/task.schema";
import { TransactionSchema } from "@/features/finance/domain/finance.schema";
import { ColorSchema, IconSchema, IdSchema } from "./schemas";

describe("bounded field schemas", () => {
  it("accepts the values the app produces", () => {
    expect(IdSchema.safeParse(crypto.randomUUID()).success).toBe(true);
    expect(ColorSchema.safeParse("#844DFE").success).toBe(true);
    expect(IconSchema.safeParse("👨‍👩‍👧‍👦").success).toBe(true);
  });

  it("rejects oversized values", () => {
    expect(IdSchema.safeParse("x".repeat(101)).success).toBe(false);
    expect(CreateTaskCategorySchema.safeParse({ name: "Casa", color: "#fff".repeat(100), icon: "🏠" }).success).toBe(false);
    expect(
      TransactionSchema.shape.categoryId.safeParse("c".repeat(5000)).success
    ).toBe(false);
  });
});
