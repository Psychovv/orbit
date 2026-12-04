import { expect, test as setup } from "@playwright/test";
import { E2E_EMAIL, E2E_PASSWORD } from "../playwright.config";

setup("entrar como dono", async ({ page }) => {
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(E2E_EMAIL);
  await page.getByPlaceholder("Senha").fill(E2E_PASSWORD);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL("/");
  await page.context().storageState({ path: "e2e/.auth/owner.json" });
});
