import { expect, test } from "@playwright/test";

test("hub abre com sessão e leva aos módulos", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL("/");
  for (const path of ["/tasks", "/finance", "/habits", "/settings"]) {
    await page.goto(path);
    await expect(page).toHaveURL(path);
    await expect(page.locator("main")).toBeVisible();
  }
});
