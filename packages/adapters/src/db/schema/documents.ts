import { sql } from "drizzle-orm";
import { check, foreignKey, index, jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, oneOf } from "./common.ts";
import { users } from "./identity.ts";

/** Giáo án, đề giáo viên lưu lại. Bảng thêm ngoài bản thiết kế (docs/QUYET-DINH.md). */
export const documents = pgTable(
  "documents",
  {
    id: id(),
    userId: uuid().notNull(),
    tool: text({ enum: ["lesson", "exam", "preschool"] }).notNull(),
    title: text().notNull(),
    content: jsonb().notNull(),
    createdAt: createdAt(),
    updatedAt: createdAt(),
  },
  (t) => [
    foreignKey({
      name: "documents_user_id_fkey",
      columns: [t.userId],
      foreignColumns: [users.id],
    }).onDelete("cascade"),
    check("documents_tool_check", oneOf(t.tool, ["lesson", "exam", "preschool"])),
    check("documents_title_check", sql`char_length(${t.title}) between 1 and 220`),
    index("documents_user_idx").on(t.userId, t.updatedAt),
  ],
);
