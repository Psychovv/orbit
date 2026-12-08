import { describe, expect, it } from "vitest";
import { levelForXp, levelProgress, xpForLevel } from "./levels";
import { nextRank, rankForLevel, RANKS } from "./ranks";

describe("xpForLevel", () => {
  it("começa do zero e cresce 100 XP a mais por nível", () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(2)).toBe(50);
    expect(xpForLevel(3)).toBe(200);
    expect(xpForLevel(10)).toBe(4050);
    expect(xpForLevel(3) - xpForLevel(2) - (xpForLevel(2) - xpForLevel(1))).toBe(100);
  });

  it("trata nível inválido como 1", () => {
    expect(xpForLevel(0)).toBe(0);
    expect(xpForLevel(-3)).toBe(0);
  });
});

describe("levelForXp", () => {
  it("acerta as fronteiras exatas", () => {
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(49)).toBe(1);
    expect(levelForXp(50)).toBe(2);
    expect(levelForXp(199)).toBe(2);
    expect(levelForXp(200)).toBe(3);
    for (let level = 1; level <= 120; level++) {
      expect(levelForXp(xpForLevel(level))).toBe(level);
      if (level > 1) expect(levelForXp(xpForLevel(level) - 1)).toBe(level - 1);
    }
  });

  it("ignora XP negativo", () => {
    expect(levelForXp(-10)).toBe(1);
  });
});

describe("levelProgress", () => {
  it("mostra quanto já foi feito e quanto falta no nível", () => {
    expect(levelProgress(125)).toEqual({
      level: 2,
      totalXp: 125,
      xpIntoLevel: 75,
      levelSpan: 150,
      xpToNext: 75,
      progress: 0.5,
    });
  });
});

describe("ranks", () => {
  it("escolhe a classe pelo nível", () => {
    expect(rankForLevel(1).id).toBe("poeira");
    expect(rankForLevel(4).id).toBe("poeira");
    expect(rankForLevel(5).id).toBe("asteroide");
    expect(rankForLevel(19).id).toBe("lua");
    expect(rankForLevel(20).id).toBe("planeta");
    expect(rankForLevel(59).id).toBe("supernova");
    expect(rankForLevel(60).id).toBe("quasar");
    expect(rankForLevel(500).id).toBe("quasar");
  });

  it("tem as classes em ordem crescente de nível", () => {
    for (let i = 1; i < RANKS.length; i++) expect(RANKS[i].minLevel).toBeGreaterThan(RANKS[i - 1].minLevel);
  });

  it("aponta a próxima classe e para no Quasar", () => {
    expect(nextRank("lua")?.id).toBe("planeta");
    expect(nextRank("quasar")).toBeNull();
  });
});
