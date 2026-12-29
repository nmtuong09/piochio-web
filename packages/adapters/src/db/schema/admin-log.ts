import { index, pgTable, text } from "drizzle-orm/pg-core";
import { createdAt, id } from "./common.ts";

/** Ai đã thêm, gỡ thành viên hay đổi lịch trực trên web. Bảng thêm ngoài bản thiết kế. */
export const adminLog = pgTable(
  "admin_log",
  { id: id(), at: createdAt(), doneByName: text().notNull(), action: text().notNull() },
  (t) => [index("admin_log_at_idx").on(t.at)],
);
