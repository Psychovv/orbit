import { describe, expect, it } from "vitest";
import { csvAmount, csvCell, transactionsCsvFilename, transactionsToCsv } from "./csv-export";
import type { FinanceCategory, Transaction } from "./finance.schema";

const base = {
  categoryId: null,
  paymentMethod: "pix" as const,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
};

const categories: FinanceCategory[] = [
  { id: "c1", name: "Mercado", type: "expense", color: "#22c55e", icon: "🛒" },
];

describe("csvCell", () => {
  it("deixa texto simples como está", () => {
    expect(csvCell("Padaria")).toBe("Padaria");
  });
  it("põe aspas com separador ou aspas", () => {
    expect(csvCell('Pão; "francês"')).toBe('"Pão; ""francês"""');
  });
  it("neutraliza fórmulas e quebras de linha", () => {
    expect(csvCell("=SOMA(A1)")).toBe("'=SOMA(A1)");
    expect(csvCell("linha 1\nlinha 2")).toBe("linha 1 linha 2");
  });
});

describe("csvAmount", () => {
  it("usa vírgula decimal e sinal", () => {
    expect(csvAmount(123456)).toBe("1234,56");
    expect(csvAmount(-505)).toBe("-5,05");
    expect(csvAmount(0)).toBe("0,00");
  });
});

describe("transactionsToCsv", () => {
  const txs: Transaction[] = [
    { ...base, id: "t2", description: "Mercado", amountCents: 4590, type: "expense", categoryId: "c1", date: "2026-12-03", paymentMethod: "cartao" },
    { ...base, id: "t1", description: "Salário", amountCents: 500000, type: "income", date: "2026-12-01", notes: "dezembro" },
    { ...base, id: "t3", description: "Fatura", amountCents: 100000, type: "expense", date: "2026-12-10", countsInBalance: false, institution: "Nubank" },
  ];

  it("gera cabeçalho, ordena por data e formata", () => {
    const csv = transactionsToCsv(txs, categories);
    expect(csv.startsWith("﻿")).toBe(true);
    const lines = csv.slice(1).trimEnd().split("\r\n");
    expect(lines[0]).toBe("Data;Descrição;Categoria;Tipo;Valor;Forma de pagamento;Banco;Observações");
    expect(lines[1]).toBe("01/12/2026;Salário;;Receita;5000,00;PIX;;dezembro");
    expect(lines[2]).toBe("03/12/2026;Mercado;Mercado;Despesa;-45,90;Cartão;;");
    expect(lines[3]).toBe("10/12/2026;Fatura;;Pagamento de fatura;-1000,00;PIX;Nubank;");
  });

  it("só cabeçalho sem lançamentos", () => {
    expect(transactionsToCsv([], []).trimEnd().split("\r\n")).toHaveLength(1);
  });

  it("nome do arquivo leva o mês", () => {
    expect(transactionsCsvFilename("2026-12")).toBe("orbit-extrato-2026-12.csv");
  });
});
