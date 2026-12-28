/** Bảng nối bài với mục và file. Tách riêng để catalog và blog không import vòng. */
import { foreignKey, index, pgTable, primaryKey, smallint, uuid } from "drizzle-orm/pg-core";
import { posts } from "./blog.ts";
import { items } from "./catalog.ts";
import { files } from "./files.ts";

export const postItems = pgTable(
  "post_items",
  {
    postId: uuid().notNull(),
    itemId: uuid().notNull(),
    position: smallint().notNull().default(1),
  },
  (t) => [
    foreignKey({
      name: "post_items_post_id_fkey",
      columns: [t.postId],
      foreignColumns: [posts.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "post_items_item_id_fkey",
      columns: [t.itemId],
      foreignColumns: [items.id],
    }).onDelete("cascade"),
    primaryKey({ name: "post_items_pkey", columns: [t.postId, t.itemId] }),
    index("post_items_item_idx").on(t.itemId),
  ],
);

export const postFiles = pgTable(
  "post_files",
  { postId: uuid().notNull(), fileId: uuid().notNull() },
  (t) => [
    foreignKey({
      name: "post_files_post_id_fkey",
      columns: [t.postId],
      foreignColumns: [posts.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "post_files_file_id_fkey",
      columns: [t.fileId],
      foreignColumns: [files.id],
    }).onDelete("restrict"),
    primaryKey({ name: "post_files_pkey", columns: [t.postId, t.fileId] }),
  ],
);
