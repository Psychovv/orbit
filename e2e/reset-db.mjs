// Cada execução do E2E começa com um banco vazio (inclusive os contadores de tentativas de login).
import { rmSync } from "node:fs";

for (const file of ["e2e.db", "e2e.db-journal", "e2e.db-wal", "e2e.db-shm"]) rmSync(file, { force: true });
