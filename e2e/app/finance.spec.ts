import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("registra uma despesa e exporta o extrato em CSV", async ({ page }) => {
  const suffix = Date.now();
  const category = `Mercado ${suffix}`;
  const description = `Feira ${suffix}`;

  // Banco do E2E começa vazio: a categoria entra pela API, com a sessão do dono.
  const created = await page.request.post("/api/finance/categories", {
    data: { name: category, type: "expense", color: "#22c55e", icon: "🛒" },
  });
  expect(created.ok()).toBe(true);

  await page.goto("/finance");
  await page.getByRole("button", { name: "Nova Transação" }).click();
  const dialog = page.getByRole("dialog", { name: "Registrar Transação" });
  await dialog.getByPlaceholder("ex: Supermercado, Aluguel, Salário, Freela...").fill(description);
  await dialog.getByPlaceholder("0,00").fill("45.90");
  await dialog.getByRole("button", { name: new RegExp(category) }).click();
  await dialog.getByRole("button", { name: "Salvar Transação" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(description)).toBeVisible();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar CSV" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^orbit-extrato-\d{4}-\d{2}\.csv$/);

  const csv = await readFile(await download.path(), "utf8");
  expect(csv).toContain("Data;Descrição;Categoria;Tipo;Valor");
  expect(csv).toContain(`${description};${category};Despesa;-45,90`);
});
