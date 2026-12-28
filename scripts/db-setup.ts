// Tạo ba tài khoản database bằng quyen.sql rồi đặt mật khẩu lấy từ .env. Chạy lại nhiều lần được.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import process from "node:process";

const accounts = [
  ["DATABASE_URL", "piochio_app"],
  ["MIGRATE_DATABASE_URL", "piochio_migrate"],
  ["APP_HOST_DATABASE_URL", "piochio_app_host"],
] as const;

const alterRoles = accounts.map(([name, role]) => {
  const url = URL.parse(process.env[name] ?? "");
  if (url?.username !== role || !url.password) {
    throw new Error(`${name} phải dùng tài khoản ${role} và có mật khẩu.`);
  }
  const password = decodeURIComponent(url.password).replaceAll("'", "''");
  return `alter role ${role} password '${password}';`;
});

const sql = [readFileSync("packages/adapters/src/db/quyen.sql", "utf8"), ...alterRoles].join("\n");
const psql = "exec -T db psql -q -v ON_ERROR_STOP=1 -U postgres -d piochio".split(" ");
const run = spawnSync("docker", ["compose", ...psql], {
  input: sql,
  stdio: ["pipe", "inherit", "inherit"],
});
if (run.status !== 0) {
  process.exitCode = 1;
} else {
  console.info(`Đã đặt quyền và mật khẩu cho ${accounts.map(([, role]) => role).join(", ")}.`);
}
