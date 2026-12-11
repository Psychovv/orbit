import { expect, test } from "@playwright/test";

test("Clawd liga e desliga nas Configurações e acompanha a navegação", async ({ page }) => {
  await page.goto("/settings");
  const clawd = page.getByTestId("clawd");
  const toggle = page.getByRole("switch", { name: "Mostrar o Clawd" });

  // Desligado no login de teste (e2e/auth.setup.ts).
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await expect(clawd).toHaveCount(0);

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await expect(clawd).toBeVisible();

  await page.goto("/tasks");
  await expect(clawd).toBeVisible();

  await page.goto("/settings");
  await toggle.click();
  await expect(clawd).toHaveCount(0);
});
