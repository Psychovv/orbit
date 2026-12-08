/**
 * Classes cósmicas da Jornada, da menor à maior. Cada uma tem a própria animação de ascensão.
 */
export const RANK_IDS = [
  "poeira",
  "asteroide",
  "lua",
  "planeta",
  "estrela",
  "gigante",
  "supernova",
  "quasar",
] as const;
export type RankId = (typeof RANK_IDS)[number];

export interface Rank {
  id: RankId;
  name: string;
  /** Nível em que a classe começa. */
  minLevel: number;
  /** Cor de destaque (barras, brilho, texto no tema escuro). */
  color: string;
  /** Versão escura da cor, legível como texto no tema claro. */
  ink: string;
  /** Frase curta mostrada na ascensão e no topo da Jornada. */
  tagline: string;
}

export const RANKS: readonly Rank[] = [
  {
    id: "poeira",
    name: "Poeira Estelar",
    minLevel: 1,
    color: "#a78bfa",
    ink: "#7c3aed",
    tagline: "Partículas soltas, prontas para se juntar.",
  },
  {
    id: "asteroide",
    name: "Asteroide",
    minLevel: 5,
    color: "#d6a35c",
    ink: "#a16207",
    tagline: "Os pedaços se juntaram. Agora você tem forma.",
  },
  {
    id: "lua",
    name: "Lua",
    minLevel: 10,
    color: "#cbd5e1",
    ink: "#475569",
    tagline: "Órbita própria. Você começou a refletir luz.",
  },
  {
    id: "planeta",
    name: "Planeta",
    minLevel: 20,
    color: "#22d3ee",
    ink: "#0e7490",
    tagline: "Gravidade suficiente para segurar os próprios anéis.",
  },
  {
    id: "estrela",
    name: "Estrela",
    minLevel: 30,
    color: "#fbbf24",
    ink: "#b45309",
    tagline: "Ignição. Agora você gera a própria luz.",
  },
  {
    id: "gigante",
    name: "Gigante Vermelha",
    minLevel: 40,
    color: "#f87171",
    ink: "#dc2626",
    tagline: "Maior, mais quente, impossível de ignorar.",
  },
  {
    id: "supernova",
    name: "Supernova",
    minLevel: 50,
    color: "#f0abfc",
    ink: "#c026d3",
    tagline: "Uma explosão que se vê de outras galáxias.",
  },
  {
    id: "quasar",
    name: "Quasar",
    minLevel: 60,
    color: "#fde68a",
    ink: "#a16207",
    tagline: "O objeto mais brilhante do universo. Não há nada acima.",
  },
];

export function rankIndex(id: RankId): number {
  return RANK_IDS.indexOf(id);
}

export function rankById(id: RankId): Rank {
  return RANKS[rankIndex(id)];
}

export function rankForLevel(level: number): Rank {
  let current = RANKS[0];
  for (const rank of RANKS) {
    if (level >= rank.minLevel) current = rank;
  }
  return current;
}

export function nextRank(id: RankId): Rank | null {
  return RANKS[rankIndex(id) + 1] ?? null;
}

export function isRankId(value: unknown): value is RankId {
  return typeof value === "string" && (RANK_IDS as readonly string[]).includes(value);
}
