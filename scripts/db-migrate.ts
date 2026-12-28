// Chạy migration bằng tài khoản piochio_migrate.
import process from "node:process";
import { runMigrations } from "../packages/adapters/src/db/migrate.ts";

const url = process.env.MIGRATE_DATABASE_URL;
if (!url) throw new Error("Thiếu MIGRATE_DATABASE_URL, chạy pnpm env:setup");
await runMigrations(url);
console.info("Đã chạy xong migration.");
