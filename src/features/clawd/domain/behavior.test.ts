import { describe, expect, it } from "vitest";
import {
  BRAIN_ACTIONS,
  DROWSY_AFTER_MS,
  HOP_MS,
  MIN_WALK_PX,
  actionDuration,
  clamp,
  eyeOffset,
  facingWithRoom,
  phraseFor,
  pickNextAction,
  pickWalkTarget,
  routePhrase,
  stepFall,
} from "./behavior";

/** Sorteio previsível: devolve os valores em sequência, repetindo o último. */
function sequence(...values: number[]) {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
}

describe("pickNextAction", () => {
  it("covers every action across the roll", () => {
    const seen = new Set<string>();
    for (let roll = 0; roll < 1; roll += 0.005) seen.add(pickNextAction(null, () => roll));
    expect([...seen].sort()).toEqual([...BRAIN_ACTIONS].sort());
  });

  it("does not repeat the previous action, except walking", () => {
    for (let roll = 0; roll < 1; roll += 0.01) {
      expect(pickNextAction("computer", () => roll)).not.toBe("computer");
    }
    expect(pickNextAction("walk", () => 0)).toBe("walk");
  });

  it("leaves out walking, jumping and dancing under reduced motion", () => {
    for (let roll = 0; roll < 1; roll += 0.01) {
      expect(["walk", "jump", "dance"]).not.toContain(pickNextAction(null, () => roll, { reducedMotion: true }));
    }
  });

  it("falls asleep when nobody touches anything for a while", () => {
    expect(pickNextAction("walk", () => 0, { inactiveMs: DROWSY_AFTER_MS })).toBe("sleep");
    expect(pickNextAction("sleep", () => 0, { inactiveMs: DROWSY_AFTER_MS * 2 })).toBe("sleep");
    expect(pickNextAction("walk", () => 0, { inactiveMs: DROWSY_AFTER_MS - 1 })).toBe("walk");
  });

  it("returns the last candidate when the roll reaches the top", () => {
    expect(pickNextAction(null, () => 0.9999999)).toBe("wave");
  });
});

describe("actionDuration", () => {
  it("lets walking, falling and dangling end on their own", () => {
    expect(actionDuration("walk", () => 0.5)).toBeNull();
    expect(actionDuration("fall", () => 0.5)).toBeNull();
    expect(actionDuration("dangle", () => 0.5)).toBeNull();
  });

  it("stays within the range of the action", () => {
    expect(actionDuration("idle", () => 0)).toBe(2500);
    expect(actionDuration("idle", () => 1)).toBe(5000);
  });

  it("makes jumps last whole hops", () => {
    for (const roll of [0, 0.3, 0.7, 1]) {
      const ms = actionDuration("jump", () => roll)!;
      expect(ms % HOP_MS).toBe(0);
      expect(ms).toBeGreaterThanOrEqual(HOP_MS * 2);
      expect(ms).toBeLessThanOrEqual(HOP_MS * 4);
    }
  });
});

describe("clamp", () => {
  it("keeps values within bounds", () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(15, 0, 10)).toBe(10);
  });

  it("falls back to the minimum when the bounds cross (tiny screens)", () => {
    expect(clamp(5, 10, 0)).toBe(10);
  });
});

describe("pickWalkTarget", () => {
  it("picks a point far enough away", () => {
    const target = pickWalkTarget(100, 0, 1000, sequence(0.11, 0.8));
    expect(Math.abs(target - 100)).toBeGreaterThanOrEqual(MIN_WALK_PX);
    expect(target).toBe(800);
  });

  it("heads for the roomier side when every roll lands nearby", () => {
    expect(pickWalkTarget(100, 0, 1000, () => 0.1)).toBe(1000);
    expect(pickWalkTarget(900, 0, 1000, () => 0.9)).toBe(0);
  });

  it("stays inside a narrow space", () => {
    const target = pickWalkTarget(10, 0, 50, () => 0.5);
    expect(target).toBeGreaterThanOrEqual(0);
    expect(target).toBeLessThanOrEqual(50);
  });
});

describe("facingWithRoom", () => {
  it("faces the side with more space", () => {
    expect(facingWithRoom(100, 0, 1000)).toBe(1);
    expect(facingWithRoom(900, 0, 1000)).toBe(-1);
  });
});

describe("stepFall", () => {
  it("speeds up while falling", () => {
    const first = stepFall({ y: 200, vy: 0 }, 16);
    const second = stepFall(first, 16);
    expect(first.landed).toBe(false);
    expect(second.vy).toBeGreaterThan(first.vy);
    expect(second.y).toBeLessThan(first.y);
  });

  it("lands on the floor", () => {
    expect(stepFall({ y: 1, vy: 1 }, 16)).toEqual({ y: 0, vy: 0, landed: true });
  });
});

describe("eyeOffset", () => {
  it("looks toward a nearby cursor", () => {
    expect(eyeOffset(100, -100)).toEqual({ x: 1, y: -1 });
    expect(eyeOffset(-100, 50)).toEqual({ x: -1, y: 1 });
  });

  it("looks straight ahead when the cursor is right on top or far away", () => {
    expect(eyeOffset(10, -10)).toEqual({ x: 0, y: 0 });
    expect(eyeOffset(1000, 0)).toEqual({ x: 0, y: 0 });
  });
});

describe("phraseFor", () => {
  it("talks when the roll is under the chance", () => {
    expect(phraseFor("wave", sequence(0.2, 0))).toBe("oi!");
    expect(phraseFor("computer", sequence(0.1, 0.99))).toBe("npm install… ainda");
  });

  it("stays quiet otherwise", () => {
    expect(phraseFor("coffee", () => 0.9)).toBeNull();
    expect(phraseFor("walk", () => 0)).toBeNull();
  });
});

describe("routePhrase", () => {
  it("comments on each module", () => {
    expect(routePhrase("/tasks", () => 0)).toBe("bora riscar umas tarefas!");
    expect(routePhrase("/finance/goals", () => 0)).toBe("de olho no saldo");
    expect(routePhrase("/", () => 0)).toBe("de volta ao hub!");
  });

  it("does not match a prefix of another word", () => {
    expect(routePhrase("/tasksx", () => 0)).toBeNull();
    expect(routePhrase("/admin", () => 0)).toBeNull();
  });
});
