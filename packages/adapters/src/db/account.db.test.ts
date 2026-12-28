import { deleteAccount, recordConsent } from "@piochio/core";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { deleteExpired } from "../jobs/cleanup.ts";
import { testDatabase } from "../test/database.ts";
import { addItem } from "../test/fixtures.ts";
import { accountUnitOfWork } from "./account.ts";

let env: Awaited<ReturnType<typeof testDatabase>>;
const removed: string[] = [];
const rows = async (query: string, values: unknown[] = []) =>
  (await env.db.$client.query(query, values)).rows;
const count = async (table: string, where = "true") =>
  Number((await rows(`select count(*) from ${table} where ${where}`))[0]?.count);

const deps = () => ({
  uow: accountUnitOfWork(env.db),
  files: { delete: async (key: string) => void removed.push(key) },
});
const addUser = async (email: string) =>
  (
    await rows(
      `insert into users (name, email, terms_version, terms_accepted_at)
       values ('[Mẫu]', $1, 'cu', now()) returning id`,
      [email],
    )
  )[0]?.id as string;

beforeAll(async () => {
  env = await testDatabase();
});
afterAll(() => env.close());

describe("tài khoản", () => {
  test("FR-TK-03: xóa thì mất dữ liệu cá nhân, báo cáo thành ẩn danh, lượt dùng giữ nguyên", async () => {
    const item = await addItem(env.db, "game", { useCount: 7 });
    const userId = await addUser("xoa@example.com");
    await rows(
      `insert into sessions (user_id, token, expires_at) values ($1, 't', now() + interval '1 day')`,
      [userId],
    );
    await rows(
      `insert into accounts (user_id, provider_id, account_id) values ($1, 'google', '1')`,
      [userId],
    );
    await rows("insert into item_users (item_id, user_id) values ($1, $2)", [item.id, userId]);
    await rows(`insert into reports (user_id, item_id, reason) values ($1, $2, 'broken')`, [
      userId,
      item.id,
    ]);
    const [file] = await rows(
      `insert into files (storage_key, kind, original_name, mime, size_bytes, sha256)
       values ('phim/1.mp4', 'video', 'phim.mp4', 'video/mp4', 1, repeat('a', 64)) returning id`,
    );
    await rows(
      `insert into video_jobs (user_id, title, brief, options, week_start, status, output_file_id, expires_at)
       values ($1, 'Phim', 'Ý', '{}', '2026-12-28', 'done', $2, now() + interval '30 days')`,
      [userId, file?.id],
    );

    const result = await deleteAccount(deps())({ kind: "teacher", userId });

    expect(result.ok).toBe(true);
    for (const table of ["users", "sessions", "accounts", "item_users", "video_jobs", "files"]) {
      expect(await count(table), table).toBe(0);
    }
    expect(await count("reports", "user_id is null")).toBe(1);
    expect((await rows("select use_count from items"))[0]?.use_count).toBe(7);
    expect(removed).toEqual(["phim/1.mp4"]);
  });

  test("FR-TK-03: xóa file phim bị lỗi thì tài khoản vẫn xóa xong, lần dọn sau xóa nốt file", async () => {
    const userId = await addUser("loi-file@example.com");
    const [file] = await rows(
      `insert into files (storage_key, kind, original_name, mime, size_bytes, sha256, created_at)
       values ('phim/2.mp4', 'video', 'phim.mp4', 'video/mp4', 1, repeat('b', 64),
               now() - interval '8 days') returning id`,
    );
    await rows(
      `insert into video_jobs (user_id, title, brief, options, week_start, status, output_file_id, expires_at)
       values ($1, 'Phim', 'Ý', '{}', '2026-12-28', 'done', $2, now() + interval '30 days')`,
      [userId, file?.id],
    );
    const broken = {
      delete: async () => {
        throw new Error("EBUSY");
      },
    };

    const result = await deleteAccount({ ...deps(), files: broken })({ kind: "teacher", userId });

    expect(result.ok).toBe(true);
    expect(await count("users")).toBe(0);
    expect(await count("files")).toBe(1);
    // Dọn mà vẫn lỗi thì còn dòng để làm lại; hết lỗi thì xóa được cả file lẫn dòng.
    await expect(deleteExpired(env.db, broken as never)).rejects.toThrow("EBUSY");
    expect(await count("files")).toBe(1);
    await deleteExpired(env.db, deps().files as never);
    expect(await count("files")).toBe(0);
    expect(removed).toContain("phim/2.mp4");
  });

  test("FR-TK-03: thành viên nhóm và khách không tự xóa được", async () => {
    await addUser("nhom@example.com");
    const member = { kind: "member", email: "nhom@example.com", name: "[Mẫu]" } as const;
    expect(await deleteAccount(deps())(member)).toMatchObject({ ok: false });
    expect(await deleteAccount(deps())({ kind: "guest" })).toMatchObject({ ok: false });
    expect(await count("users")).toBe(1);
  });

  test("BR-10: xác nhận giáo viên giữ ngày đầu tiên; đồng ý lại ghi phiên bản mới", async () => {
    const userId = await addUser("gv@example.com");
    const at = (day: string) =>
      recordConsent({
        uow: accountUnitOfWork(env.db),
        clock: { now: () => new Date(day) },
        termsVersion: "moi",
      })({ kind: "teacher", userId }, { teacher: true, terms: true });
    await at("2026-12-01T00:00:00Z");
    await at("2026-12-20T00:00:00Z");
    const [user] = await rows(
      "select terms_version, teacher_confirmed_at from users where id = $1",
      [userId],
    );
    expect(user?.terms_version).toBe("moi");
    expect(new Date(user?.teacher_confirmed_at).toISOString()).toBe("2026-12-01T00:00:00.000Z");
  });
});
