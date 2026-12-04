import { expect, test } from "@playwright/test";

test.describe("sem sessão", () => {
  test("página do app manda para o login", async ({ page }) => {
    await page.goto("/finance");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Entrar no Orbit" })).toBeVisible();
  });

  test("API responde 401", async ({ request }) => {
    const res = await request.get("/api/tasks/crud");
    expect(res.status()).toBe(401);
  });

  test("cadastro fica fechado no uso pessoal", async ({ request }) => {
    const res = await request.get("/signup");
    expect(res.status()).toBe(404);
  });

  test("manifest e service worker são públicos", async ({ request }) => {
    const manifest = await request.get("/manifest.webmanifest");
    expect(manifest.ok()).toBe(true);
    expect((await manifest.json()).short_name).toBe("Orbit");
    expect((await request.get("/sw.js")).ok()).toBe(true);
  });

  test("página offline é pública", async ({ page }) => {
    await page.goto("/offline.html");
    await expect(page.getByRole("heading", { name: "Você está sem conexão" })).toBeVisible();
  });
});

test("cabeçalhos de segurança", async ({ request }) => {
  const res = await request.get("/login");
  const headers = res.headers();
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["content-security-policy"]).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
});

test("senha errada não entra", async ({ page }) => {
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill("e2e@orbit.test");
  await page.getByPlaceholder("Senha").fill("errada");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByText("Credenciais inválidas.")).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});
