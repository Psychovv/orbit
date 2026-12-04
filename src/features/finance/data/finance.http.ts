import type {
  FinanceCategoriesRepository,
  RecurringTransactionsRepository,
  SavingsGoalsRepository,
  TransactionsRepository,
} from "./finance.repository";
import type { DateRange } from "@/shared/lib/date-utils";
import { apiFetch, fetchJson, jsonBody } from "@/shared/lib/http";

export function createHttpTransactionsRepository(): TransactionsRepository {
  return {
    async list(range?: DateRange) {
      const params = new URLSearchParams();
      if (range) {
        params.set("from", range.from);
        params.set("to", range.to);
      }
      return fetchJson(`/api/finance/crud?${params}`);
    },
    async create(input) {
      return fetchJson("/api/finance/crud", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
    },
    async update(id, patch) {
      return fetchJson(`/api/finance/crud/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
    },
    async remove(id) {
      await apiFetch(`/api/finance/crud/${id}`, { method: "DELETE" });
    },
    async restore(transaction) {
      return fetchJson(`/api/finance/crud/${transaction.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(transaction),
      });
    },
  };
}

export function createHttpFinanceCategoriesRepository(): FinanceCategoriesRepository {
  return {
    async list() {
      return fetchJson("/api/finance/categories");
    },
    async create(input) {
      return fetchJson("/api/finance/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
    },
    async update(id, patch) {
      return fetchJson(`/api/finance/categories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
    },
    async remove(id) {
      await apiFetch(`/api/finance/categories/${id}`, { method: "DELETE" });
    },
  };
}

export function createHttpRecurringTransactionsRepository(): RecurringTransactionsRepository {
  return {
    list: () => fetchJson("/api/finance/recurring"),
    create: (input) => fetchJson("/api/finance/recurring", jsonBody("POST", input)),
    update: (id, patch) => fetchJson(`/api/finance/recurring/${encodeURIComponent(id)}`, jsonBody("PATCH", patch)),
    async remove(id) {
      await apiFetch(`/api/finance/recurring/${encodeURIComponent(id)}`, { method: "DELETE" });
    },
  };
}

export function createHttpSavingsGoalsRepository(): SavingsGoalsRepository {
  return {
    list: () => fetchJson("/api/finance/goals"),
    create: (input) => fetchJson("/api/finance/goals", jsonBody("POST", input)),
    update: (id, patch) => fetchJson(`/api/finance/goals/${encodeURIComponent(id)}`, jsonBody("PATCH", patch)),
    async remove(id) {
      await apiFetch(`/api/finance/goals/${encodeURIComponent(id)}`, { method: "DELETE" });
    },
  };
}
