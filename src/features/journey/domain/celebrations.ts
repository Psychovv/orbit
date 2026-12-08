import { isRankId, rankForLevel, rankIndex, type RankId } from "./ranks";
import { XP_SOURCE_LABELS, type XpSource } from "./rules";
import type { XpEvent } from "./journey";

/**
 * O que este navegador já celebrou. Guarda o maior nível visto: desfazer uma tarefa e refazê-la
 * não repete a animação de subida.
 */
export interface SeenState {
  level: number;
  rank: RankId;
  /** Já viu o "despertar" ao abrir a Jornada pela primeira vez. */
  awakened: boolean;
}

export function parseSeenState(raw: unknown): SeenState | null {
  if (!raw || typeof raw !== "object") return null;
  const { level, rank, awakened } = raw as Record<string, unknown>;
  if (typeof level !== "number" || !Number.isFinite(level) || level < 1 || !isRankId(rank)) return null;
  return { level: Math.floor(level), rank, awakened: awakened === true };
}

export type Celebration =
  | { kind: "level"; level: number }
  | { kind: "rank"; level: number; rank: RankId }
  | { kind: "awakening"; level: number; rank: RankId };

/** Celebração devida ao passar de `seen` para `level`. Subir de classe engole a subida de nível. */
export function celebrationFor(seen: SeenState, level: number): Celebration | null {
  if (level <= seen.level) return null;
  const rank = rankForLevel(level).id;
  if (rankIndex(rank) > rankIndex(seen.rank)) return { kind: "rank", level, rank };
  return { kind: "level", level };
}

/**
 * Põe uma celebração na fila. O despertar já mostra o nível e a classe atuais, então substitui as
 * subidas automáticas ainda na fila (sem isso, a primeira visita mostrava "Subiu de nível" antes).
 * Reprises pedidas na tela de classes ficam.
 */
export function enqueue<T extends Celebration & { replay?: boolean }>(queue: readonly T[], celebration: T): T[] {
  if (celebration.kind !== "awakening") return [...queue, celebration];
  return [...queue.filter((item) => item.replay), celebration];
}

export function advanceSeen(seen: SeenState, level: number): SeenState {
  if (level <= seen.level) return seen;
  const rank = rankForLevel(level).id;
  return { ...seen, level, rank: rankIndex(rank) > rankIndex(seen.rank) ? rank : seen.rank };
}

export interface XpGain {
  xp: number;
  /** Fontes do ganho, da que rendeu mais para a que rendeu menos. */
  sources: XpSource[];
  /** Descrição curta do maior ganho ("Água · 5 seguidos"). */
  headline: string;
}

/**
 * Compara dois retratos da Jornada (id → XP) e devolve o que foi ganho. Perdas (desfazer) não
 * geram aviso. `null` quando nada subiu.
 */
export function diffXp(previous: ReadonlyMap<string, number>, events: XpEvent[]): XpGain | null {
  const bySource = new Map<XpSource, number>();
  let xp = 0;
  let top: { xp: number; label: string } | null = null;

  for (const event of events) {
    const delta = event.xp - (previous.get(event.id) ?? 0);
    if (delta <= 0) continue;
    xp += delta;
    bySource.set(event.source, (bySource.get(event.source) ?? 0) + delta);
    if (!top || delta > top.xp) top = { xp: delta, label: event.label };
  }

  if (xp <= 0 || !top) return null;
  const sources = [...bySource.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s);
  return { xp, sources, headline: top.label };
}

export function snapshotXp(events: XpEvent[]): Map<string, number> {
  return new Map(events.map((e) => [e.id, e.xp]));
}

export function describeSources(sources: XpSource[]): string {
  return sources.map((s) => XP_SOURCE_LABELS[s]).join(" + ");
}
