import { describe, expect, it } from "vitest";
import { advanceSeen, celebrationFor, describeSources, diffXp, enqueue, parseSeenState, snapshotXp, type Celebration } from "./celebrations";
import type { XpEvent } from "./journey";

const seen = { level: 8, rank: "asteroide" as const, awakened: true };

describe("celebrationFor", () => {
  it("não celebra sem subir de nível", () => {
    expect(celebrationFor(seen, 8)).toBeNull();
    expect(celebrationFor(seen, 6)).toBeNull();
  });

  it("celebra subida de nível dentro da mesma classe", () => {
    expect(celebrationFor(seen, 9)).toEqual({ kind: "level", level: 9 });
  });

  it("troca a subida de nível pela de classe quando cruza a fronteira", () => {
    expect(celebrationFor(seen, 10)).toEqual({ kind: "rank", level: 10, rank: "lua" });
    expect(celebrationFor(seen, 25)).toEqual({ kind: "rank", level: 25, rank: "planeta" });
  });
});

describe("enqueue", () => {
  type Queued = Celebration & { replay?: boolean };
  const levelUp: Queued = { kind: "level", level: 3 };
  const rankUp: Queued = { kind: "rank", level: 5, rank: "asteroide" };
  const replay: Queued = { kind: "rank", level: 5, rank: "lua", replay: true };
  const awakening: Queued = { kind: "awakening", level: 5, rank: "asteroide" };

  it("acrescenta no fim", () => {
    expect(enqueue<Queued>([levelUp], rankUp)).toEqual([levelUp, rankUp]);
  });

  it("o despertar substitui as subidas automáticas e mantém as reprises", () => {
    expect(enqueue<Queued>([levelUp, replay, rankUp], awakening)).toEqual([replay, awakening]);
  });
});

describe("advanceSeen", () => {
  it("guarda só o maior nível visto", () => {
    expect(advanceSeen(seen, 5)).toBe(seen);
    expect(advanceSeen(seen, 12)).toEqual({ level: 12, rank: "lua", awakened: true });
  });
});

describe("parseSeenState", () => {
  it("aceita um estado válido e recusa lixo", () => {
    expect(parseSeenState({ level: 3, rank: "poeira", awakened: true })).toEqual({ level: 3, rank: "poeira", awakened: true });
    expect(parseSeenState({ level: 3, rank: "poeira" })).toEqual({ level: 3, rank: "poeira", awakened: false });
    expect(parseSeenState({ level: 0, rank: "poeira" })).toBeNull();
    expect(parseSeenState({ level: 3, rank: "buraco-negro" })).toBeNull();
    expect(parseSeenState("x")).toBeNull();
    expect(parseSeenState(null)).toBeNull();
  });
});

const event = (id: string, xp: number, source: XpEvent["source"] = "task", label = id): XpEvent => ({
  id,
  xp,
  source,
  label,
  date: "2026-12-08",
});

describe("diffXp", () => {
  it("soma só o que subiu e aponta o maior ganho", () => {
    const before = snapshotXp([event("task:a", 10), event("habit:h:1", 15, "habit")]);
    const gain = diffXp(before, [
      event("task:a", 10),
      event("habit:h:1", 15, "habit"),
      event("habit:h:2", 16, "habit", "Água · 2 seguidos"),
      event("daily:2026-12-08", 50, "daily", "Missão diária cumprida"),
    ]);
    expect(gain).toEqual({ xp: 66, sources: ["daily", "habit"], headline: "Missão diária cumprida" });
  });

  it("ignora perdas", () => {
    const before = snapshotXp([event("task:a", 10)]);
    expect(diffXp(before, [])).toBeNull();
    expect(diffXp(before, [event("task:a", 10)])).toBeNull();
  });

  it("descreve as fontes em português", () => {
    expect(describeSources(["habit", "daily"])).toBe("Hábitos + Missões");
  });
});
