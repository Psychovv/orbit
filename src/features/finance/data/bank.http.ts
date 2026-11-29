import type { BankAccount, BankConnection, BankSyncResult, CardBill } from "../domain/bank.schema";
import { fetchJson } from "@/shared/lib/http";

export const bankApi = {
  listConnections: () => fetchJson<BankConnection[]>("/api/finance/bank/connections"),

  listBills: () => fetchJson<CardBill[]>("/api/finance/bank/bills"),

  listAccounts: () => fetchJson<BankAccount[]>("/api/finance/bank/accounts"),

  addConnection: (itemId: string) =>
    fetchJson<{ connection: BankConnection; sync: BankSyncResult }>("/api/finance/bank/connections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId }),
    }),

  removeConnection: (itemId: string) =>
    fetchJson<void>(`/api/finance/bank/connections/${encodeURIComponent(itemId)}`, { method: "DELETE" }),

  syncAll: () =>
    fetchJson<BankSyncResult[]>("/api/finance/bank/sync", {
      method: "POST",
      // Um pouco abaixo do maxDuration=60 da rota, para o botão não girar sem feedback.
      signal: AbortSignal.timeout(55_000),
    }),
};
