/** Mục yêu thích: mỗi người chỉ đọc và sửa danh sách của mình. */
import type { Actor } from "@piochio/core";
import { and, desc, eq } from "drizzle-orm";
import type { Db } from "./client.ts";
import { itemFavorites, items } from "./schema/index.ts";
import { userIdOf } from "./user-id.ts";

const one = (userId: string, itemId: string) =>
  and(eq(itemFavorites.userId, userId), eq(itemFavorites.itemId, itemId));

/** Trả false khi không có tài khoản, hoặc mục không đang đăng. Bỏ đánh dấu thì lúc nào cũng được. */
export async function setFavorite(db: Db, actor: Actor, itemId: string, on: boolean) {
  const userId = await userIdOf(db, actor);
  if (!userId) return false;
  if (!on) {
    await db.delete(itemFavorites).where(one(userId, itemId));
    return true;
  }
  const [item] = await db
    .select({ id: items.id })
    .from(items)
    .where(and(eq(items.id, itemId), eq(items.status, "published")));
  if (!item) return false;
  await db.insert(itemFavorites).values({ userId, itemId }).onConflictDoNothing();
  return true;
}

export async function isFavorite(db: Db, actor: Actor, itemId: string) {
  const userId = await userIdOf(db, actor);
  if (!userId) return false;
  const rows = await db
    .select({ id: itemFavorites.itemId })
    .from(itemFavorites)
    .where(one(userId, itemId));
  return rows.length > 0;
}

/** Mục đã đánh dấu và còn đang đăng, mới đánh dấu đứng đầu. */
export async function listFavorites(db: Db, actor: Actor) {
  const userId = await userIdOf(db, actor);
  if (!userId) return [];
  return db
    .select({ slug: items.slug, title: items.title, type: items.type })
    .from(itemFavorites)
    .innerJoin(items, eq(items.id, itemFavorites.itemId))
    .where(and(eq(itemFavorites.userId, userId), eq(items.status, "published")))
    .orderBy(desc(itemFavorites.createdAt));
}
