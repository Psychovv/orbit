import { PAYMENT_METHOD_LABELS, type FinanceCategory, type Transaction } from "./finance.schema";

/**
 * Extrato em CSV para abrir no Excel / Google Sheets em português:
 * separador `;`, vírgula decimal, data DD/MM/AAAA e BOM para o Excel reconhecer o UTF-8.
 */
const HEADER = ["Data", "Descrição", "Categoria", "Tipo", "Valor", "Forma de pagamento", "Banco", "Observações"];

/** Aspas só quando precisa; aspas internas dobradas. Fórmulas (=, +, -, @) viram texto. */
export function csvCell(value: string): string {
  let text = value.replace(/\r?\n/g, " ");
  if (/^[=+\-@\t]/.test(text)) text = `'${text}`;
  return /[";]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** 123456 → "1234,56"; despesas saem negativas para somar direto na planilha. */
export function csvAmount(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)},${String(abs % 100).padStart(2, "0")}`;
}

function csvDate(dateKey: string): string {
  const [y, m, d] = dateKey.split("-");
  return `${d}/${m}/${y}`;
}

export function transactionsToCsv(transactions: Transaction[], categories: FinanceCategory[]): string {
  const names = new Map(categories.map((c) => [c.id, c.name]));
  const rows = [...transactions]
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
    .map((tx) => {
      const amount = csvAmount(tx.type === "expense" ? -tx.amountCents : tx.amountCents);
      // O valor tem sinal de menos de propósito: fica fora do `csvCell` para não virar texto.
      return [
        csvCell(csvDate(tx.date)),
        csvCell(tx.description),
        csvCell(tx.categoryId ? (names.get(tx.categoryId) ?? "") : ""),
        csvCell(tx.type === "income" ? "Receita" : tx.countsInBalance === false ? "Pagamento de fatura" : "Despesa"),
        amount,
        csvCell(PAYMENT_METHOD_LABELS[tx.paymentMethod]),
        csvCell(tx.institution ?? ""),
        csvCell(tx.notes ?? ""),
      ].join(";");
    });
  return `﻿${[HEADER.join(";"), ...rows].join("\r\n")}\r\n`;
}

export function transactionsCsvFilename(monthKey: string): string {
  return `orbit-extrato-${monthKey}.csv`;
}
