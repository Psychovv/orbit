import type { CSSProperties } from "react";
import type { Rank } from "../domain/ranks";

/**
 * Variáveis CSS da classe: `--rank` (destaque) e `--rank-ink` (texto no tema claro).
 * Use com `text-[var(--rank-ink)] dark:text-[var(--rank)]`.
 */
export function rankVars(rank: Rank): CSSProperties {
  return { "--rank": rank.color, "--rank-ink": rank.ink } as CSSProperties;
}

export const RANK_TEXT = "text-[var(--rank-ink)] dark:text-[var(--rank)]";
