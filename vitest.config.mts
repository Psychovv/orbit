import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      // Regras puras e servidor: onde ficam os testes. A UI é coberta pelo E2E.
      include: ["src/**/domain/**/*.ts", "src/shared/lib/**/*.ts", "src/server/**/*.ts", "src/config/**/*.ts"],
      exclude: ["**/*.test.ts", "**/*.types.ts"],
      reporter: ["text-summary", "json-summary", "html"],
      // Piso um pouco abaixo do atual: impede que a cobertura caia sem ninguém ver. Suba junto com ela.
      thresholds: { statements: 48, branches: 45, functions: 45, lines: 48 },
    },
  },
});
