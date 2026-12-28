import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const tests = "{apps,packages,games}/*/src/**";

export default defineConfig({
  test: {
    projects: [
      {
        resolve: { alias: { "@": fileURLToPath(new URL("apps/web/src", import.meta.url)) } },
        test: {
          name: "don-vi",
          include: [`${tests}/*.test.{ts,tsx}`, "scripts/**/*.test.ts"],
          exclude: [`${tests}/*.db.test.ts`],
        },
      },
      {
        // Cần Docker: PostgreSQL thật qua Testcontainers.
        test: {
          name: "database",
          include: [`${tests}/*.db.test.ts`],
          globalSetup: ["packages/adapters/src/test/postgres.ts"],
          testTimeout: 30_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
});
