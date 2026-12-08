/**
 * Curva de níveis da Jornada. O XP total para chegar ao nível N é 50·(N−1)²:
 * cada nível pede 100 XP a mais que o anterior (50, 150, 250…).
 */
export const LEVEL_XP_UNIT = 50;

/** XP total acumulado para alcançar `level` (nível 1 = 0 XP). */
export function xpForLevel(level: number): number {
  const n = Math.max(1, Math.floor(level));
  return LEVEL_XP_UNIT * (n - 1) * (n - 1);
}

/** Nível correspondente a um total de XP. */
export function levelForXp(totalXp: number): number {
  const xp = Math.max(0, Math.floor(totalXp));
  let level = Math.floor(1 + Math.sqrt(xp / LEVEL_XP_UNIT));
  // Corrige arredondamento do ponto flutuante nas fronteiras.
  while (xpForLevel(level + 1) <= xp) level += 1;
  while (level > 1 && xpForLevel(level) > xp) level -= 1;
  return level;
}

export interface LevelProgress {
  level: number;
  totalXp: number;
  /** XP ganho dentro do nível atual. */
  xpIntoLevel: number;
  /** XP que o nível atual pede do começo ao fim. */
  levelSpan: number;
  /** XP que falta para o próximo nível. */
  xpToNext: number;
  /** 0–1 dentro do nível atual. */
  progress: number;
}

export function levelProgress(totalXp: number): LevelProgress {
  const xp = Math.max(0, Math.floor(totalXp));
  const level = levelForXp(xp);
  const start = xpForLevel(level);
  const end = xpForLevel(level + 1);
  const levelSpan = end - start;
  const xpIntoLevel = xp - start;
  return {
    level,
    totalXp: xp,
    xpIntoLevel,
    levelSpan,
    xpToNext: end - xp,
    progress: levelSpan > 0 ? xpIntoLevel / levelSpan : 0,
  };
}
