import { expect, test } from "@playwright/test";

test("Ctrl+K abre a busca e navega por uma ação", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Buscar no Orbit" });
  await expect(dialog).toBeVisible();

  await page.getByRole("combobox", { name: "Buscar" }).fill("financas");
  await expect(dialog.getByRole("option", { name: /Ir para finanças/ })).toBeVisible();
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/finance/);
  await expect(dialog).toBeHidden();
});

test("botão do cabeçalho abre a busca e Esc fecha", async ({ page }) => {
  await page.goto("/tasks");
  await page.getByRole("button", { name: "Buscar (Ctrl+K)" }).click();
  const dialog = page.getByRole("dialog", { name: "Buscar no Orbit" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});
