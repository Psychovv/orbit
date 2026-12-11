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
  isPerchUsable,
  landingPerch,
  leapDuration,
  leapPosition,
  perchStand,
  phraseFor,
  pickNextAction,
  pickPerch,
  pickWalkTarget,
  planStarSnack,
  routePhrase,
  stepFall,
  type Perch,
} from "./behavior";

/** Sorteio previsível: devolve os valores em sequência, repetindo o último. */
function sequence(...values: number[]) {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
}

describe("pickNextAction", () => {
  it("covers every action across the roll", () => {
    const seen = new Set<string>();
    for (let roll = 0; roll < 1; roll += 0.005) seen.add(pickNextAction(null, () => roll, { canLeap: true, canSnack: true }));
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
      expect(["walk", "jump", "dance", "leap"]).not.toContain(
        pickNextAction(null, () => roll, { reducedMotion: true, canLeap: true })
      );
    }
  });

  it("falls asleep when nobody touches anything for a while", () => {
    expect(pickNextAction("walk", () => 0, { inactiveMs: DROWSY_AFTER_MS })).toBe("sleep");
    expect(pickNextAction("sleep", () => 0, { inactiveMs: DROWSY_AFTER_MS * 2 })).toBe("sleep");
    expect(pickNextAction("walk", () => 0, { inactiveMs: DROWSY_AFTER_MS - 1 })).toBe("walk");
  });

  it("returns the last candidate when the roll reaches the top", () => {
    expect(pickNextAction(null, () => 0.9999999)).toBe("water");
    expect(pickNextAction("water", () => 0.9999999)).toBe("coin");
  });

  it("snacks on a star only when one is in reach", () => {
    const withSnack = new Set<string>();
    const without = new Set<string>();
    for (let roll = 0; roll < 1; roll += 0.005) {
      withSnack.add(pickNextAction(null, () => roll, { canSnack: true }));
      without.add(pickNextAction(null, () => roll));
    }
    expect(withSnack.has("snack")).toBe(true);
    expect(without.has("snack")).toBe(false);
  });

  it("favors the actions of the open module", () => {
    const count = (pathname?: string) => {
      let hits = 0;
      for (let roll = 0; roll < 1; roll += 0.001) if (pickNextAction(null, () => roll, { pathname }) === "coin") hits++;
      return hits;
    };
    expect(count("/finance")).toBeGreaterThan(count("/tasks") * 2);
    expect(count("/finance/goals")).toBe(count("/finance"));
  });

  it("only leaps from the floor when there is a card to land on", () => {
    for (let roll = 0; roll < 1; roll += 0.01) {
      expect(pickNextAction(null, () => roll)).not.toBe("leap");
    }
  });

  it("can always leap down from a card, and leaves the desk and telescope behind", () => {
    const seen = new Set<string>();
    for (let roll = 0; roll < 1; roll += 0.005) seen.add(pickNextAction(null, () => roll, { perched: true }));
    expect(seen.has("leap")).toBe(true);
    expect(seen.has("computer")).toBe(false);
    expect(seen.has("telescope")).toBe(false);
  });
});

describe("actionDuration", () => {
  it("lets walking, falling and dangling end on their own", () => {
    expect(actionDuration("walk", () => 0.5)).toBeNull();
    expect(actionDuration("fall", () => 0.5)).toBeNull();
    expect(actionDuration("dangle", () => 0.5)).toBeNull();
    expect(actionDuration("leap", () => 0.5)).toBeNull();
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

const viewport = { width: 1280, height: 720, headerBottom: 64 };
const sprite = { width: 60, height: 48 };
const card = (left: number, right: number, top: number): Perch => ({ left, right, top });

describe("isPerchUsable", () => {
  it("accepts a visible, wide card with room above", () => {
    expect(isPerchUsable(card(300, 600, 400), viewport, sprite)).toBe(true);
  });

  it("rejects narrow cards, cards under the header and cards at the floor or off screen", () => {
    expect(isPerchUsable(card(300, 360, 400), viewport, sprite)).toBe(false);
    expect(isPerchUsable(card(300, 600, 100), viewport, sprite)).toBe(false);
    expect(isPerchUsable(card(300, 600, 700), viewport, sprite)).toBe(false);
    expect(isPerchUsable(card(300, 600, 900), viewport, sprite)).toBe(false);
    expect(isPerchUsable(card(1300, 1600, 400), viewport, sprite)).toBe(false);
  });
});

describe("perchStand", () => {
  it("keeps him on top of the card", () => {
    expect(perchStand(card(300, 600, 400), viewport, sprite)).toEqual({ minX: 304, maxX: 536, y: 320 });
  });
});

describe("pickPerch", () => {
  const perches = [card(300, 600, 400), card(700, 1000, 300), card(300, 360, 400)];

  it("picks a usable card and a landing spot on it", () => {
    const pick = pickPerch(perches, { x: 400, y: 0 }, viewport, sprite, () => 0)!;
    expect(pick).toEqual({ index: 0, x: 304, y: 320 });
  });

  it("skips the card he is on and the unusable ones", () => {
    const pick = pickPerch(perches, { x: 400, y: 320 }, viewport, sprite, () => 0.99, 0)!;
    expect(pick.index).toBe(1);
    expect(pick.x).toBeGreaterThanOrEqual(704);
    expect(pick.x).toBeLessThanOrEqual(936);
  });

  it("prefers nearby cards", () => {
    let near = 0;
    for (let roll = 0; roll < 1; roll += 0.01) {
      if (pickPerch(perches, { x: 350, y: 0 }, viewport, sprite, () => roll)!.index === 0) near++;
    }
    expect(near).toBeGreaterThan(50);
  });

  it("returns null when nothing fits", () => {
    expect(pickPerch([card(300, 360, 400)], { x: 0, y: 0 }, viewport, sprite, () => 0)).toBeNull();
  });
});

describe("leapDuration", () => {
  it("grows with the distance, within limits", () => {
    expect(leapDuration(0, 0)).toBe(520);
    expect(leapDuration(300, 200)).toBeGreaterThan(leapDuration(100, 50));
    expect(leapDuration(5000, 5000)).toBe(1100);
  });
});

describe("leapPosition", () => {
  it("starts and ends at the two points", () => {
    const from = { x: 100, y: 0 };
    const to = { x: 400, y: 300 };
    expect(leapPosition(from, to, 0)).toEqual(from);
    const end = leapPosition(from, to, 1);
    expect(end.x).toBeCloseTo(400);
    expect(end.y).toBeCloseTo(300);
  });

  it("rises above the higher point along the way", () => {
    const from = { x: 0, y: 0 };
    const to = { x: 300, y: 300 };
    const peak = Math.max(...Array.from({ length: 101 }, (_, i) => leapPosition(from, to, i / 100).y));
    expect(peak).toBeGreaterThan(300);
    const down = Math.max(...Array.from({ length: 101 }, (_, i) => leapPosition(to, from, i / 100).y));
    expect(down).toBeGreaterThan(300);
  });

  it("arcs even on a flat jump", () => {
    expect(leapPosition({ x: 0, y: 100 }, { x: 200, y: 100 }, 0.5).y).toBeCloseTo(128);
  });
});

describe("landingPerch", () => {
  const perches = [card(300, 600, 400), card(300, 600, 250)];

  it("catches him on the highest card he falls through", () => {
    // y acima do chão: card 0 em 320, card 1 em 470
    expect(landingPerch(perches, 400, 500, 300, viewport, sprite)).toBe(1);
    expect(landingPerch(perches, 400, 400, 300, viewport, sprite)).toBe(0);
  });

  it("lets him fall past cards he is not above", () => {
    expect(landingPerch(perches, 100, 500, 300, viewport, sprite)).toBeNull();
    expect(landingPerch(perches, 400, 300, 200, viewport, sprite)).toBeNull();
  });
});

describe("planStarSnack", () => {
  const floor = { minX: 100, maxX: 1200 };

  it("climbs the card right below the star", () => {
    // Card com o topo em 400: a cabeça dele fica em 352; estrela logo acima.
    const plan = planStarSnack([{ x: 450, y: 250 }], [card(300, 600, 400)], viewport, sprite, floor);
    expect(plan).toEqual({ starIndex: 0, perchIndex: 0, x: 420, y: 320 });
  });

  it("eats from the floor when that is closer", () => {
    const plan = planStarSnack([{ x: 1000, y: 560 }], [card(300, 600, 400)], viewport, sprite, floor);
    expect(plan).toEqual({ starIndex: 0, perchIndex: null, x: 970, y: 0 });
  });

  it("prefers a card over the floor when both reach the star", () => {
    // Do chão a estrela fica a 172px; da ponta do card, a 240px. O chão paga 120px de penalidade.
    const plan = planStarSnack([{ x: 800, y: 500 }], [card(300, 600, 600)], viewport, sprite, floor);
    expect(plan).toEqual({ starIndex: 0, perchIndex: 0, x: 536, y: 120 });
  });

  it("picks the star closest to a place to stand", () => {
    const plan = planStarSnack(
      [
        { x: 450, y: 120 },
        { x: 450, y: 300 },
      ],
      [card(300, 600, 400)],
      viewport,
      sprite,
      floor
    );
    expect(plan?.starIndex).toBe(1);
  });

  it("ignores stars behind cards, under the header, behind the sidebar or out of reach", () => {
    const perches = [card(300, 600, 400)];
    expect(planStarSnack([{ x: 450, y: 450 }], perches, viewport, sprite, floor)).toBeNull();
    expect(planStarSnack([{ x: 450, y: 40 }], perches, viewport, sprite, floor)).toBeNull();
    expect(planStarSnack([{ x: 50, y: 600 }], perches, viewport, sprite, floor)).toBeNull();
    expect(planStarSnack([{ x: 1000, y: 100 }], perches, viewport, sprite, floor)).toBeNull();
  });

  it("returns null without stars", () => {
    expect(planStarSnack([], [card(300, 600, 400)], viewport, sprite, floor)).toBeNull();
  });
});
