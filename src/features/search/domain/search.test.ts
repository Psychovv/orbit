import { describe, expect, it } from "vitest";
import { normalizeSearch, scoreMatch, searchItems } from "./search";

describe("normalizeSearch", () => {
  it("ignora acentos, caixa e espaços", () => {
    expect(normalizeSearch("  Pão   de AÇÚCAR ")).toBe("pao de acucar");
  });
});

describe("scoreMatch", () => {
  it("não casa sem consulta", () => {
    expect(scoreMatch("   ", { title: "Mercado" })).toBe(0);
  });

  it("exige todas as palavras", () => {
    expect(scoreMatch("conta luz", { title: "Conta de luz" })).toBeGreaterThan(0);
    expect(scoreMatch("conta agua", { title: "Conta de luz" })).toBe(0);
  });

  it("casa sem acento com texto acentuado", () => {
    expect(scoreMatch("farmacia", { title: "Farmácia" })).toBeGreaterThan(0);
  });

  it("procura nos extras com peso menor", () => {
    const inTitle = scoreMatch("academia", { title: "Academia" });
    const inExtra = scoreMatch("academia", { title: "Treino", extra: ["academia do bairro"] });
    expect(inExtra).toBeGreaterThan(0);
    expect(inTitle).toBeGreaterThan(inExtra);
  });

  it("ignora extras vazios", () => {
    expect(scoreMatch("x", { title: "Algo", extra: [undefined, null, ""] })).toBe(0);
  });
});

describe("searchItems", () => {
  const items = [
    { id: 1, title: "Comprar leite" },
    { id: 2, title: "Leite" },
    { id: 3, title: "Ligar para o banco" },
    { id: 4, title: "Pagar boleto do leite condensado" },
  ];

  it("ordena título exato e começo primeiro", () => {
    expect(searchItems("leite", items).map((i) => i.id)).toEqual([2, 1, 4]);
  });

  it("respeita o limite", () => {
    expect(searchItems("l", items, 2)).toHaveLength(2);
  });

  it("devolve vazio sem consulta", () => {
    expect(searchItems("", items)).toEqual([]);
  });
});
