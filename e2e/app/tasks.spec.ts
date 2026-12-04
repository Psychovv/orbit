import { expect, test } from "@playwright/test";

test("cria uma tarefa e usa o checklist", async ({ page }) => {
  const title = `Viagem ${Date.now()}`;
  await page.goto("/tasks");

  // Abre o formulário pela busca, que funciona igual no desktop e no celular.
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox", { name: "Buscar" }).fill("nova tarefa");
  await page.keyboard.press("Enter");

  await page.getByPlaceholder("ex: Treinar guitarra, ler artigo, estudar...").fill(title);
  await page.getByRole("button", { name: "Adicionar Tarefa", exact: true }).click();

  await page.getByText(title).first().click();
  const detail = page.getByRole("dialog", { name: title });
  await expect(detail).toBeVisible();

  const newItem = detail.getByRole("textbox", { name: "Novo item do checklist" });
  await newItem.fill("Passaporte");
  await newItem.press("Enter");
  await newItem.fill("Seguro viagem");
  await newItem.press("Enter");
  await expect(detail.getByText("0/2")).toBeVisible();

  await detail.getByRole("checkbox", { name: "Passaporte" }).click();
  await expect(detail.getByText("1/2")).toBeVisible();

  // As mudanças vão juntas para o servidor; fechar o diálogo grava na hora.
  const saved = page.waitForResponse((res) => res.request().method() === "PATCH" && res.url().includes("/api/tasks/crud/"));
  await detail.getByRole("button", { name: "Fechar" }).first().click();
  expect((await saved).ok()).toBe(true);

  // Continua salvo depois de recarregar (veio do banco, não só do cache).
  await page.reload();
  await expect(page.getByLabel("Checklist: 1 de 2").first()).toBeVisible();
});
