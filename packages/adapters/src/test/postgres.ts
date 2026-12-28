/** Dựng một PostgreSQL thật cho kiểm thử, kèm database mẫu đã chạy quyền và migration. */
import { readFileSync } from "node:fs";
import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { Client } from "pg";
import type { TestProject } from "vitest/node";
import { runMigrations } from "../db/migrate.ts";

declare module "vitest" {
  interface ProvidedContext {
    postgres: { port: number; host: string; containerId: string };
  }
}

export const PASSWORD = "chi-dung-khi-kiem-thu";
export const roleUrl = (host: string, port: number, role: string, database: string) =>
  `postgres://${role}:${PASSWORD}@${host}:${port}/${database}`;

export async function run(url: string, sql: string) {
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    return await client.query(sql);
  } finally {
    await client.end();
  }
}

export default async function setup(project: TestProject) {
  // Không kéo thêm image dọn dẹp: container được dừng ở hàm trả về.
  process.env.TESTCONTAINERS_RYUK_DISABLED = "true";
  const container = await new PostgreSqlContainer("postgres:18")
    .withUsername("postgres")
    .withPassword(PASSWORD)
    .start();
  const host = container.getHost();
  const port = container.getPort();
  const admin = (database: string) => roleUrl(host, port, "postgres", database);

  await run(admin("postgres"), "create database mau");
  await run(admin("mau"), readFileSync(new URL("../db/quyen.sql", import.meta.url), "utf8"));
  for (const role of ["piochio_migrate", "piochio_app", "piochio_app_host"]) {
    await run(admin("mau"), `alter role ${role} password '${PASSWORD}'`);
  }
  await runMigrations(roleUrl(host, port, "piochio_migrate", "mau"));

  project.provide("postgres", { host, port, containerId: container.getId() });
  return async () => {
    await container.stop();
  };
}
