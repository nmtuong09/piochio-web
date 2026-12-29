import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, test } from "vitest";
import { testDatabase } from "../test/database.ts";
import {
  aiSpent,
  countAccounts,
  listAccounts,
  listIdleMembers,
  setAdmin,
  signUpsByWeek,
} from "./admin.ts";
import { findMember } from "./identity.ts";

let env: Awaited<ReturnType<typeof testDatabase>>;
const ids: Record<string, string> = {};
const sql = async (text: string, values: unknown[] = []) =>
  (await env.db.$client.query(text, values)).rows;

/** Thứ Hai của tuần đang xét. */
const WEEK = "2026-12-28";
const request = (user: string | null, status: string, over: Record<string, unknown> = {}) => {
  const row = { week: WEEK, day: WEEK, credit: true, reserved: 3000, actual: 800, ...over };
  return sql(
    `insert into ai_requests (user_id, idempotency_key, tool_key, uses_credit, status, week_start,
       day, reserved_vnd, actual_vnd, error_code, settled_at)
     values ($1, $2, 'lesson', $3, $4, $5, $6, $7, $8, $9, case when $4 = 'reserved' then null else now() end)`,
    [
      user,
      randomUUID(),
      row.credit,
      status,
      row.week,
      row.day,
      row.reserved,
      status === "reserved" ? null : row.actual,
      over.error ?? null,
    ],
  );
};

beforeAll(async () => {
  env = await testDatabase();
  await sql(
    "insert into members (email, name) values ('an@example.com','An'),('chi@example.com','Chi')",
  );
  for (const [key, email, confirmed, at] of [
    ["an", "an@example.com", false, "2026-12-20T16:59:00Z"], // Chủ nhật 23:59 giờ Việt Nam
    ["hanh", "hanh@example.com", true, "2026-12-20T17:01:00Z"], // Thứ Hai 00:01 giờ Việt Nam
    ["minh", "minh@example.com", false, "2026-12-29T02:00:00Z"],
  ] as const) {
    const [row] = await sql(
      `insert into users (name, email, terms_version, terms_accepted_at, teacher_confirmed_at, created_at)
       values ($1, $2, 'v1', now(), case when $3 then now() end, $4) returning id`,
      [`[Mẫu] ${key}`, email, confirmed, at],
    );
    ids[key] = row.id;
  }
  await request(ids.hanh ?? "", "succeeded");
  await request(ids.hanh ?? "", "reserved");
  await request(ids.hanh ?? "", "failed", { error: "cancelled_charged" });
  await request(ids.hanh ?? "", "failed", { error: "provider" }); // trả lượt, tiền vẫn ghi
  await request(ids.hanh ?? "", "succeeded", { week: "2026-12-21", day: "2026-12-27" });
  await request(null, "succeeded"); // tài khoản đã xóa: tiền vẫn tính
  for (const status of ["done", "failed"]) {
    const [file] = await sql(
      `insert into files (storage_key, kind, original_name, mime, size_bytes, sha256)
       values ($1, 'video', 'a', 'video/mp4', 1, repeat('a', 64)) returning id`,
      [randomUUID()],
    );
    await sql(
      `insert into video_jobs (user_id, title, brief, options, status, week_start, output_file_id, expires_at)
       values ($1, 'Phim', 'x', '{}', $2, $3, $4, now())`,
      [ids.hanh, status, WEEK, file.id],
    );
  }
});
afterAll(() => env.close());

test("danh sách tài khoản: mới nhất trước, đếm lượt AI như lúc xét lượt, không tính phim hỏng", async () => {
  const rows = await listAccounts(env.db, WEEK);
  expect(rows.map((row) => row.email)).toEqual([
    "minh@example.com",
    "hanh@example.com",
    "an@example.com",
  ]);
  expect(rows[1]).toMatchObject({ aiUsed: 3, films: 1, memberName: null, isAdmin: null });
  expect(rows[0]).toMatchObject({ aiUsed: 0, films: 0, confirmedAt: null });
  expect(rows[2]).toMatchObject({ memberName: "An", isAdmin: false });
  // Không có cột nào chứa nội dung thầy cô nhập.
  expect(Object.keys(rows[0] ?? {}).sort()).toEqual([
    "aiUsed",
    "confirmedAt",
    "createdAt",
    "email",
    "films",
    "id",
    "isAdmin",
    "memberName",
    "name",
  ]);
  expect(await listIdleMembers(env.db)).toEqual([{ name: "Chi", email: "chi@example.com" }]);
});

test("tổng quan: tuần tính theo giờ Việt Nam, tiền gồm phần đang giữ và tài khoản đã xóa", async () => {
  expect(await countAccounts(env.db)).toEqual({ total: 3, members: 1, confirmed: 1 });
  const weeks = await signUpsByWeek(env.db, new Date("2026-12-13T17:00:00Z"));
  expect(Object.fromEntries(weeks)).toEqual({ "2026-12-14": 1, "2026-12-21": 1, "2026-12-28": 1 });
  expect(await aiSpent(env.db, WEEK, "2026-12-29")).toBe(800 * 4 + 3000);
  expect(await aiSpent(env.db, "2026-12-01", "2027-01-01")).toBe(800 * 5 + 3000);
});

test("quyền quản trị: chỉ đặt được cho thành viên, gỡ khỏi nhóm là mất", async () => {
  expect(await setAdmin(env.db, "hanh@example.com", true)).toBeUndefined();
  expect((await findMember(env.db, "an@example.com"))?.isAdmin).toBe(false);
  expect(await setAdmin(env.db, "An@example.com", true)).toBe("An");
  expect((await findMember(env.db, "an@example.com"))?.isAdmin).toBe(true);
  expect(await setAdmin(env.db, "an@example.com", false)).toBe("An");
  expect((await findMember(env.db, "an@example.com"))?.isAdmin).toBe(false);
});
