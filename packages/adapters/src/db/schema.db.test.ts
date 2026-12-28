import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, test } from "vitest";
import { testDatabase } from "../test/database.ts";
import { run } from "../test/postgres.ts";

let migrated: Awaited<ReturnType<typeof testDatabase>>;
let design: Awaited<ReturnType<typeof testDatabase>>;

const file = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

beforeAll(async () => {
  migrated = await testDatabase();
  design = await testDatabase("template0");
  await run(design.url("postgres"), file("./quyen.sql"));
  await run(design.url("piochio_migrate"), file("./thiet-ke.sql"));
  await run(design.url("postgres"), file("./quyen.sql"));
});
afterAll(async () => {
  await migrated.close();
  await design.close();
});

/** Mỗi câu lệnh một phần tử, sắp xếp để thứ tự tạo không tính là khác nhau. */
function structure(target: typeof migrated) {
  const dump = execFileSync(
    "docker",
    ["exec", target.containerId, "pg_dump", "-U", "postgres", "--schema-only", target.name],
    { encoding: "utf8" },
  );
  return (
    dump
      .replace(/^(--|\\|SET |SELECT pg_catalog).*$/gm, "")
      // Bảng ghi migration và cột thêm "Bản thử" (docs/QUYET-DINH.md) không có trong bản thiết kế.
      .replace(/(CREATE|ALTER) TABLE (ONLY )?public\.migrations\b[^;]*;/g, "")
      .replace(/GRANT [^;]*ON TABLE public\.migrations\b[^;]*;/g, "")
      .replace(/,\n {4}beta_subject text/g, "")
      .split(/;\s*\n/)
      .map((statement) => statement.trim())
      .filter(Boolean)
      .sort()
  );
}

test("migration sinh đúng cấu trúc và quyền của schema.sql", () => {
  const expected = structure(design);
  expect(expected.length).toBeGreaterThan(100);
  expect(structure(migrated)).toEqual(expected);
});

test("NFR-06: tài khoản app-host chỉ đọc được view của nó", async () => {
  const url = migrated.url("piochio_app_host");
  await expect(run(url, "select * from app_host_files")).resolves.toBeDefined();
  for (const table of ["users", "items", "files", "members"]) {
    await expect(run(url, `select * from ${table}`)).rejects.toThrow(/permission denied/);
  }
});
