import { describe, expect, it } from "vitest";
import { isAllowedWebhookIp, isValidWebhookSecret, PluggyWebhookEventSchema } from "./webhook-auth";

const SECRET = "a".repeat(64);

describe("isValidWebhookSecret", () => {
  it("accepts the exact secret", () => {
    expect(isValidWebhookSecret(SECRET, SECRET)).toBe(true);
  });

  it("rejects missing, wrong or differently sized secrets", () => {
    expect(isValidWebhookSecret(null, SECRET)).toBe(false);
    expect(isValidWebhookSecret("", SECRET)).toBe(false);
    expect(isValidWebhookSecret("b".repeat(64), SECRET)).toBe(false);
    expect(isValidWebhookSecret(SECRET.slice(1), SECRET)).toBe(false);
  });

  it("refuses everything when the configured secret is missing or too short", () => {
    expect(isValidWebhookSecret("short", "short")).toBe(false);
    expect(isValidWebhookSecret("anything", undefined)).toBe(false);
  });
});

describe("isAllowedWebhookIp", () => {
  it("allows any IP when no list is configured", () => {
    expect(isAllowedWebhookIp("1.2.3.4", undefined)).toBe(true);
    expect(isAllowedWebhookIp("1.2.3.4", " ")).toBe(true);
  });

  it("only allows listed IPs when configured", () => {
    expect(isAllowedWebhookIp("52.67.145.81", "52.67.145.81, 10.0.0.1")).toBe(true);
    expect(isAllowedWebhookIp("1.2.3.4", "52.67.145.81")).toBe(false);
  });
});

describe("PluggyWebhookEventSchema", () => {
  it("parses transaction events and drops unknown fields", () => {
    const parsed = PluggyWebhookEventSchema.parse({
      event: "transactions/created",
      eventId: "evt",
      itemId: "44444444-4444-4444-8444-444444444444",
      accountId: "55555555-5555-4555-8555-555555555555",
      createdTransactionsLink: "https://evil.example/steal",
    });
    expect(parsed).not.toHaveProperty("createdTransactionsLink");
    expect(parsed.event).toBe("transactions/created");
  });

  it("rejects non-UUID identifiers", () => {
    expect(PluggyWebhookEventSchema.safeParse({ event: "item/updated", itemId: "../../etc" }).success).toBe(false);
    expect(
      PluggyWebhookEventSchema.safeParse({ event: "transactions/deleted", transactionIds: ["x"] }).success
    ).toBe(false);
  });
});
