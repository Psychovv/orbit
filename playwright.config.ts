import { defineConfig, devices } from "@playwright/test";

/**
 * E2E contra o build de produção no modo `http`, com um SQLite descartável.
 * Antes: `pnpm e2e:build` (o modo de dados entra no bundle no build). Depois: `pnpm test:e2e`.
 */
const PORT = Number(process.env.E2E_PORT ?? 3100);
export const E2E_EMAIL = "e2e@orbit.test";
export const E2E_PASSWORD = "senha-de-teste-e2e";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    { name: "public", testMatch: /public\/.*\.spec\.ts/, use: { ...devices["Desktop Chrome"] } },
    {
      name: "app",
      testMatch: /app\/.*\.spec\.ts/,
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"], storageState: "e2e/.auth/owner.json" },
    },
  ],
  webServer: {
    command: `node e2e/reset-db.mjs && pnpm exec node scripts/db-push.mjs && pnpm start -p ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      DATABASE_URL: "file:e2e.db",
      AUTH_SECRET: "e2e-secret-que-so-serve-para-o-teste-0123456789",
      AUTH_EMAIL: E2E_EMAIL,
      AUTH_PASSWORD: E2E_PASSWORD,
      GEMINI_API_KEY: "",
    },
  },
});
