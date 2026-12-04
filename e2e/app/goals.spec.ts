import { expect, test } from "@playwright/test";

test("cria uma meta, guarda dinheiro e desfaz", async ({ page }) => {
  const name = `Notebook ${Date.now()}`;
  await page.goto("/finance");

  await page.getByRole("button", { name: "Nova meta" }).click();
  const dialog = page.getByRole("dialog", { name: "Nova meta" });
  await dialog.getByPlaceholder("ex: Viagem, reserva de emergência, notebook...").fill(name);
  await dialog.getByPlaceholder("6000,00").fill("4000");
  await dialog.getByRole("button", { name: "Criar meta" }).click();
  await expect(dialog).toBeHidden();

  const card = page.getByRole("article", { name });
  await expect(card.getByText("Sem prazo")).toBeVisible();

  await card.getByRole("textbox", { name: `Valor para ${name}` }).fill("1000");
  await card.getByRole("button", { name: "Guardar" }).click();
  await expect(card.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "25");

  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(card.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");

  await card.getByRole("textbox", { name: `Valor para ${name}` }).fill("4000");
  await card.getByRole("button", { name: "Guardar" }).click();
  await expect(card.getByText("Concluída")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("article", { name }).getByText("Concluída")).toBeVisible();
});
