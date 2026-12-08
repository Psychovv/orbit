import { expect, test } from "@playwright/test";

test("desperta a Jornada e ganha XP pela missão diária", async ({ page }) => {
  const name = `Alongar ${Date.now()}`;
  const created = await page.request.post("/api/habits", {
    data: {
      name,
      icon: "🧘",
      color: "#844DFE",
      period: "anytime",
      type: "boolean",
      frequencyType: "daily",
    },
  });
  expect(created.ok()).toBe(true);

  // Primeira visita: o Sistema desperta com a animação da classe atual.
  await page.goto("/journey");
  const awakening = page.getByRole("dialog", { name: /^Despertar:/ });
  // Aparece depois que todos os dados carregam; runner de CI frio pode demorar.
  await expect(awakening).toBeVisible({ timeout: 10_000 });
  await awakening.getByRole("button", { name: "Continuar" }).click();
  await expect(awakening).toBeHidden();

  // O hábito novo entra na missão do dia; marcar dá XP na hora.
  const objective = page.getByRole("checkbox", { name, exact: true });
  await expect(objective).toHaveAttribute("aria-checked", "false");
  await objective.click();
  await expect(objective).toHaveAttribute("aria-checked", "true");
  // 15 do check-in (mais 50 se ele fechar a missão do dia, quando o spec roda sozinho).
  await expect(page.getByText(/^\+(15|65) XP$/)).toBeVisible();

  // Gravou no banco, e o despertar não volta depois de recarregar.
  await page.reload();
  await expect(page.getByRole("checkbox", { name, exact: true })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("dialog", { name: /^Despertar:/ })).toHaveCount(0);

  // Desmarcar tira o XP de novo.
  await page.getByRole("checkbox", { name, exact: true }).click();
  await expect(page.getByRole("checkbox", { name, exact: true })).toHaveAttribute("aria-checked", "false");
});
