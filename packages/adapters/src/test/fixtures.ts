import { searchText } from "@piochio/core";
import type { Db } from "../db/client.ts";
import { items } from "../db/schema/index.ts";

type Item = typeof items.$inferInsert;

/** Một mục Đã đăng đủ trường; ghi đè trường nào cần thử. */
export async function addItem(db: Db, slug: string, over: Partial<Item> = {}) {
  const values: Item = {
    slug,
    type: "app",
    appGroup: "game",
    title: `Mục ${slug}`,
    summary: "Mô tả ngắn",
    launchKind: "builtin",
    status: "published",
    publishedAt: new Date("2026-12-01T03:00:00Z"),
    ...over,
  };
  const [row] = await db
    .insert(items)
    .values({ ...values, searchText: searchText(values.title ?? "", values.summary ?? "") })
    .returning();
  if (!row) throw new Error("Không thêm được mục");
  return row;
}
