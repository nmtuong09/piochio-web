import { type Actor, recordUse } from "@piochio/core";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { testDatabase } from "../test/database.ts";
import { addItem } from "../test/fixtures.ts";
import { hitRateLimit } from "./rate-limit.ts";
import { items, itemUsers, users } from "./schema/index.ts";
import { usageUnitOfWork } from "./usage.ts";

let env: Awaited<ReturnType<typeof testDatabase>>;
let now = new Date("2026-12-28T02:00:00Z");

const use = (itemId: string, browserId: string, actor: Actor = { kind: "guest" }) =>
  recordUse({ uow: usageUnitOfWork(env.db), clock: { now: () => now } })(actor, {
    itemId,
    browserId,
  });
const count = async (id: string) =>
  (await env.db.select().from(items).where(eq(items.id, id)))[0]?.useCount;

beforeAll(async () => {
  env = await testDatabase();
});
afterAll(() => env.close());

describe("đếm lượt dùng", () => {
  test("FR-CHO-06 BR-09: 3 lần trong ngày tính 1, hôm sau tính thêm 1", async () => {
    const item = await addItem(env.db, "ba-lan");
    const browser = crypto.randomUUID();
    for (let i = 0; i < 3; i++) await use(item.id, browser);
    expect(await count(item.id)).toBe(1);

    // 17:30 UTC đã là 0:30 ngày 29 ở Việt Nam.
    now = new Date("2026-12-28T17:30:00Z");
    expect(await use(item.id, browser)).toEqual({ ok: true, value: { counted: true } });
    expect(await count(item.id)).toBe(2);
  });

  test("BR-09: nhiều yêu cầu cùng lúc chỉ tính 1", async () => {
    const item = await addItem(env.db, "cung-luc");
    const browser = crypto.randomUUID();
    await Promise.all(Array.from({ length: 8 }, () => use(item.id, browser)));
    expect(await count(item.id)).toBe(1);
  });

  test("FR-CHO-06: thành viên nhóm không được tính", async () => {
    const item = await addItem(env.db, "thanh-vien");
    await use(item.id, crypto.randomUUID(), {
      kind: "member",
      email: "a@example.com",
      name: "[Mẫu] An",
    });
    expect(await count(item.id)).toBe(0);
  });

  test("giáo viên đăng nhập được ghi vào item_users, kể cả khi lượt bị trùng", async () => {
    const item = await addItem(env.db, "giao-vien");
    const [teacher] = await env.db
      .insert(users)
      .values({
        name: "[Mẫu] cô A",
        email: "co.a@example.com",
        termsVersion: "mau",
        termsAcceptedAt: now,
      })
      .returning();
    if (!teacher) throw new Error("thiếu giáo viên");
    const browser = crypto.randomUUID();
    await use(item.id, browser);
    await use(item.id, browser, { kind: "teacher", userId: teacher.id });
    expect(await env.db.select().from(itemUsers).where(eq(itemUsers.itemId, item.id))).toHaveLength(
      1,
    );
    expect(await count(item.id)).toBe(1);
  });

  test("lỗi giữa giao dịch thì không còn lượt nào được ghi", async () => {
    const item = await addItem(env.db, "hoan-tac");
    const browser = crypto.randomUUID();
    const failed = use(item.id, browser, {
      kind: "teacher",
      userId: "00000000-0000-7000-8000-00000000ffff",
    });
    await expect(failed).rejects.toThrow();
    expect(await count(item.id)).toBe(0);
    expect(await use(item.id, browser)).toEqual({ ok: true, value: { counted: true } });
  });

  test("mục nháp hoặc đã ẩn thì không tính", async () => {
    const draft = await addItem(env.db, "con-nhap", { status: "draft", publishedAt: null });
    expect(await use(draft.id, crypto.randomUUID())).toEqual({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });
});

test("giới hạn tần suất theo cửa sổ", async () => {
  const hit = (at: string) =>
    hitRateLimit(env.db, { key: "thu", max: 2, windowSeconds: 3600, now: new Date(at) });
  expect((await hit("2026-12-28T02:01:00Z")).allowed).toBe(true);
  expect((await hit("2026-12-28T02:02:00Z")).allowed).toBe(true);
  expect(await hit("2026-12-28T02:03:00Z")).toEqual({
    allowed: false,
    retryAt: new Date("2026-12-28T03:00:00Z"),
  });
  expect((await hit("2026-12-28T03:00:00Z")).allowed).toBe(true);
});
