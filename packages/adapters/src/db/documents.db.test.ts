import type { SavedDocInput } from "@piochio/contracts";
import { type Actor, documents } from "@piochio/core";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { testDatabase } from "../test/database.ts";
import { documentsUnitOfWork } from "./documents.ts";

let env: Awaited<ReturnType<typeof testDatabase>>;
let now = new Date("2026-12-29T02:00:00Z");
const use = () => documents({ uow: documentsUnitOfWork(env.db), clock: { now: () => now } });
const rows = async (query: string, values: unknown[] = []) =>
  (await env.db.$client.query(query, values)).rows;
const teacher = async (email: string): Promise<Actor> => ({
  kind: "teacher",
  userId: (
    await rows(
      `insert into users (name, email, terms_version, terms_accepted_at)
       values ('[Mẫu]', $1, 'cu', now()) returning id`,
      [email],
    )
  )[0]?.id,
});
const lesson = (title: string): SavedDocInput => ({
  tool: "lesson",
  content: {
    title,
    subject: "Toán",
    grade: "8",
    periods: "1",
    goals: [],
    equipment: "",
    activities: [],
    manual: true,
  },
});
const value = <T>(result: { ok: true; value: T } | { ok: false }) => {
  if (!result.ok) throw new Error(JSON.stringify(result));
  return result.value;
};

beforeAll(async () => {
  env = await testDatabase();
});
afterAll(() => env.close());

describe("Bài của tôi", () => {
  test("lưu, mở, sửa, nhân bản, xóa; bài mới sửa đứng đầu", async () => {
    const me = await teacher("a@example.com");
    const first = value(await use().create(me, lesson("Bài một"))).id;
    now = new Date("2026-12-29T03:00:00Z");
    const second = value(await use().create(me, lesson(""))).id;
    now = new Date("2026-12-29T04:00:00Z");
    value(await use().update(me, first, lesson("Bài một, sửa")));
    expect(value(await use().list(me)).map((row) => row.title)).toEqual([
      "Bài một, sửa",
      "Kế hoạch bài dạy chưa đặt tên",
    ]);
    const copy = value(await use().copy(me, first)).id;
    expect(value(await use().get(me, copy))).toMatchObject({
      title: "Bài một, sửa (bản sao)",
      content: { title: "Bài một, sửa", manual: true },
    });
    value(await use().remove(me, second));
    expect(value(await use().list(me))).toHaveLength(2);
  });

  test("người khác không mở, sửa, nhân bản hay xóa được; khách bị từ chối", async () => {
    const owner = await teacher("b@example.com");
    const other = await teacher("c@example.com");
    const id = value(await use().create(owner, lesson("Của riêng"))).id;
    const missing = { ok: false, error: { code: "NOT_FOUND" } };
    expect(await use().get(other, id)).toEqual(missing);
    expect(await use().update(other, id, lesson("Chiếm"))).toEqual(missing);
    expect(await use().copy(other, id)).toEqual(missing);
    expect(await use().remove(other, id)).toEqual(missing);
    expect(value(await use().list(other))).toEqual([]);
    expect(value(await use().get(owner, id)).title).toBe("Của riêng");
    expect(await use().list({ kind: "guest" })).toEqual({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
  });

  test("tối đa 100 bài một tài khoản, lưu cùng lúc cũng không vượt", async () => {
    const me = await teacher("d@example.com");
    await rows(
      `insert into documents (user_id, tool, title, content)
       select $1, 'lesson', 'x', '{}' from generate_series(1, 99)`,
      [me.kind === "teacher" ? me.userId : ""],
    );
    const tries = await Promise.all([1, 2, 3].map(() => use().create(me, lesson("thêm"))));
    expect(tries.filter((one) => one.ok)).toHaveLength(1);
    expect(tries.find((one) => !one.ok)).toEqual({
      ok: false,
      error: { code: "DOCUMENT_LIMIT" },
    });
  });

  test("FR-TK-03: xóa tài khoản thì mất luôn bài đã lưu", async () => {
    const me = await teacher("e@example.com");
    value(await use().create(me, lesson("Sẽ mất")));
    const id = me.kind === "teacher" ? me.userId : "";
    await rows("delete from users where id = $1", [id]);
    expect(await rows("select 1 from documents where user_id = $1", [id])).toEqual([]);
  });
});
