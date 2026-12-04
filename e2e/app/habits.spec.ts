import { expect, test } from "@playwright/test";

test("marca um hábito e guarda a nota do dia", async ({ page }) => {
  const name = `Ler ${Date.now()}`;
  const created = await page.request.post("/api/habits", {
    data: {
      name,
      icon: "📚",
      color: "#844DFE",
      period: "anytime",
      type: "boolean",
      frequencyType: "daily",
    },
  });
  expect(created.ok()).toBe(true);

  await page.goto("/habits");
  await page.getByRole("button", { name: `Concluir ${name}` }).click();
  await expect(page.getByRole("button", { name: `Desmarcar ${name}` })).toBeVisible();

  const card = page.locator("div.group").filter({ hasText: name }).first();
  await card.getByRole("button", { name: "Adicionar nota do dia" }).click();
  const dialog = page.getByRole("dialog", { name: `📚 ${name}` });
  await dialog.getByRole("textbox", { name: "Nota" }).fill("20 páginas antes de dormir");
  await dialog.getByRole("button", { name: "Salvar" }).click();
  await expect(card.getByText("“20 páginas antes de dormir”")).toBeVisible();

  // Desmarcar não apaga a nota, e ela continua depois de recarregar.
  await page.getByRole("button", { name: `Desmarcar ${name}` }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: `Concluir ${name}` })).toBeVisible();
  await expect(page.getByText("“20 páginas antes de dormir”")).toBeVisible();
});
