/**
 * Escreve a cobertura do Vitest (coverage/coverage-summary.json) como tabela Markdown
 * no resumo do job do GitHub Actions. Fora do Actions, imprime no terminal.
 */
import { appendFileSync, readFileSync } from "node:fs";

const { total } = JSON.parse(readFileSync("coverage/coverage-summary.json", "utf8"));
const rows = ["statements", "branches", "functions", "lines"].map((key) => {
  const { pct, covered, total: count } = total[key];
  return `| ${key} | ${pct.toFixed(1)}% | ${covered}/${count} |`;
});
const markdown = ["### Cobertura dos testes", "", "| Métrica | % | Cobertos |", "|---|---|---|", ...rows, ""].join("\n");

if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
else console.log(markdown);
