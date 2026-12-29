import type { Actor } from "@piochio/core";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { testDatabase } from "../test/database.ts";
import { addItem } from "../test/fixtures.ts";
import { isFavorite, listFavorites, setFavorite } from "./favorites.ts";

let env: Awaited<ReturnType<typeof testDatabase>>;
const rows = async (query: string, values: unknown[] = []) =>
  (await env.db.$client.query(query, values)).rows;
const teacher = async (email: string) => {
  const [row] = await rows(
    `insert into users (name, email, terms_version, terms_accepted_at)
     values ('[Mẫu]', $1, 'cu', now()) returning id`,
    [email],
  );
  return { kind: "teacher", userId: row?.id as string } satisfies Actor;
};

beforeAll(async () => {
  env = await testDatabase();
});
afterAll(() => env.close());

describe("mục yêu thích", () => {
  test("mỗi người một danh sách; đánh dấu hai lần vẫn một; bỏ được", async () => {
    const item = await addItem(env.db, "yt-game");
    const me = await teacher("yt1@example.com");
    const other = await teacher("yt2@example.com");
    expect(await setFavorite(env.db, me, item.id, true)).toBe(true);
    expect(await setFavorite(env.db, me, item.id, true)).toBe(true);
    expect((await listFavorites(env.db, me)).map((one) => one.slug)).toEqual(["yt-game"]);
    expect(await listFavorites(env.db, other)).toEqual([]);
    expect(await isFavorite(env.db, other, item.id)).toBe(false);
    await setFavorite(env.db, other, item.id, false);
    expect(await isFavorite(env.db, me, item.id)).toBe(true);
    await setFavorite(env.db, me, item.id, false);
    expect(await listFavorites(env.db, me)).toEqual([]);
  });

  test("không đánh dấu được mục chưa đăng; mục bị ẩn thì rời danh sách; khách bị từ chối", async () => {
    const draft = await addItem(env.db, "yt-nhap", { status: "draft", publishedAt: null });
    const shown = await addItem(env.db, "yt-an");
    const me = await teacher("yt3@example.com");
    expect(await setFavorite(env.db, me, draft.id, true)).toBe(false);
    expect(await setFavorite(env.db, { kind: "guest" }, shown.id, true)).toBe(false);
    await setFavorite(env.db, me, shown.id, true);
    await rows("update items set status = 'hidden' where id = $1", [shown.id]);
    expect(await listFavorites(env.db, me)).toEqual([]);
  });

  test("FR-TK-03: xóa tài khoản thì mất dấu yêu thích", async () => {
    const item = await addItem(env.db, "yt-xoa");
    const me = await teacher("yt4@example.com");
    await setFavorite(env.db, me, item.id, true);
    await rows("delete from users where id = $1", [me.userId]);
    expect(await rows("select 1 from item_favorites where user_id = $1", [me.userId])).toEqual([]);
  });
});
