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
      // Bảng ghi migration và cột thêm "Bản thử", "Chữ lúc báo cáo", "Quản trị viên" (docs/QUYET-DINH.md) không có trong bản thiết kế.
      .replace(/(CREATE|ALTER) TABLE (ONLY )?public\.migrations\b[^;]*;/g, "")
      .replace(/GRANT [^;]*ON TABLE public\.migrations\b[^;]*;/g, "")
      .replace(/,\n {4}beta_subject text/g, "")
      .replace(/,\n {4}reported_text text/g, "")
      .replace(/,\n {4}is_admin boolean DEFAULT false NOT NULL/g, "")
      .split(/;\s*\n/)
      // Bảng "Bài của tôi" thêm sau bản thiết kế (docs/QUYET-DINH.md).
      .filter((statement) => !/\b(documents|item_favorites|admin_log)(_\w+)?\b/.test(statement))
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

// Thêm cột chứa dữ liệu về người thì phải thêm vào đây, và vào trang Dữ liệu cá nhân.
test("FR-TC-02 NFR-05: cột chứa dữ liệu về người khớp danh sách đã công bố", () => {
  const rows = execFileSync(
    "docker",
    [
      "exec",
      migrated.containerId,
      "psql",
      "-U",
      "postgres",
      "-d",
      migrated.name,
      "-Atc",
      `select table_name || '.' || column_name from information_schema.columns
       where table_schema = 'public'
         and column_name ~ '(email|user_id|browser_id|^ip_|user_agent|_by_name|reviewer|author|teacher|terms|phone|image$)'
       order by 1`,
    ],
    { encoding: "utf8" },
  );
  expect(rows.trim().split("\n")).toMatchInlineSnapshot(`
    [
      "accounts.user_id",
      "admin_log.done_by_name",
      "ai_requests.user_id",
      "comments.user_id",
      "documents.user_id",
      "duty_weeks.member_email",
      "item_favorites.user_id",
      "item_users.user_id",
      "items.author_name",
      "members.email",
      "needs.browser_id",
      "needs.email",
      "needs.seen_by_name",
      "posts.author_name",
      "publications.published_by_name",
      "publications.reviewer_name",
      "publications.rights_confirmed_by_name",
      "ratings.user_id",
      "reports.decided_by_name",
      "reports.user_id",
      "sessions.ip_address",
      "sessions.user_agent",
      "sessions.user_id",
      "usage_events.browser_id",
      "users.email",
      "users.email_verified",
      "users.image",
      "users.teacher_confirmed_at",
      "users.terms_accepted_at",
      "users.terms_version",
      "video_jobs.user_id",
    ]
  `);
});
