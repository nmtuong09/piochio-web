import { foreignKey, index, pgTable, primaryKey, uuid } from "drizzle-orm/pg-core";
import { items } from "./catalog.ts";
import { createdAt } from "./common.ts";
import { users } from "./identity.ts";

/** Mục trên chợ giáo viên đánh dấu yêu thích. Bảng thêm ngoài bản thiết kế. */
export const itemFavorites = pgTable(
  "item_favorites",
  { userId: uuid().notNull(), itemId: uuid().notNull(), createdAt: createdAt() },
  (t) => [
    foreignKey({
      name: "item_favorites_user_id_fkey",
      columns: [t.userId],
      foreignColumns: [users.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "item_favorites_item_id_fkey",
      columns: [t.itemId],
      foreignColumns: [items.id],
    }).onDelete("cascade"),
    primaryKey({ name: "item_favorites_pkey", columns: [t.userId, t.itemId] }),
    index("item_favorites_item_idx").on(t.itemId),
  ],
);
