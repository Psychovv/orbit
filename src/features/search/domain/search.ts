/**
 * Busca da paleta de comandos (Ctrl+K): sem diferença de maiúsculas nem acentos,
 * com pontuação simples para o melhor resultado aparecer primeiro.
 */

export interface Searchable {
  /** Texto principal (título da tarefa, descrição do lançamento, nome do hábito). */
  title: string;
  /** Textos secundários que também casam, com peso menor (observações, categoria). */
  extra?: (string | undefined | null)[];
}

/** Minúsculas, sem acentos e com espaços normalizados. */
export function normalizeSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Pontua um item para a consulta. 0 = não casa.
 * Todas as palavras da consulta precisam aparecer (no título ou nos extras).
 */
export function scoreMatch(query: string, item: Searchable): number {
  const q = normalizeSearch(query);
  if (!q) return 0;
  const title = normalizeSearch(item.title);
  const extra = normalizeSearch((item.extra ?? []).filter(Boolean).join(" "));

  let score = 0;
  for (const word of q.split(" ")) {
    if (title.startsWith(word)) score += 30;
    else if (title.split(" ").some((w) => w.startsWith(word))) score += 20;
    else if (title.includes(word)) score += 10;
    else if (extra.includes(word)) score += 3;
    else return 0;
  }
  if (title === q) score += 50;
  else if (title.startsWith(q)) score += 25;
  // Entre empates, o título mais curto é o mais específico.
  return score - Math.min(title.length, 100) / 100;
}

/** Filtra e ordena pela pontuação, no máximo `limit` itens. Mantém a ordem original nos empates. */
export function searchItems<T extends Searchable>(query: string, items: T[], limit = 8): T[] {
  return items
    .map((item, index) => ({ item, index, score: scoreMatch(query, item) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((r) => r.item);
}
