/** Lượt dùng và nhu cầu giáo viên. */
import { sql } from "drizzle-orm";
import {
  check,
  date,
  foreignKey,
  index,
  pgTable,
  primaryKey,
  text,
  uuid,
} from "drizzle-orm/pg-core";
import { items } from "./catalog.ts";
import { createdAt, id, oneOf, time } from "./common.ts";
import { users } from "./identity.ts";

export const usageEvents = pgTable(
  "usage_events",
  {
    itemId: uuid().notNull(),
    browserId: uuid().notNull(),
    day: date().notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    foreignKey({
      name: "usage_events_item_id_fkey",
      columns: [t.itemId],
      foreignColumns: [items.id],
    }).onDelete("cascade"),
    // BR-09: một trình duyệt, một mục, một ngày tính một lượt.
    primaryKey({ name: "usage_events_pkey", columns: [t.itemId, t.browserId, t.day] }),
    index("usage_events_day_idx").on(t.day),
  ],
);

export const itemUsers = pgTable(
  "item_users",
  { itemId: uuid().notNull(), userId: uuid().notNull(), firstUsedAt: createdAt() },
  (t) => [
    foreignKey({
      name: "item_users_item_id_fkey",
      columns: [t.itemId],
      foreignColumns: [items.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "item_users_user_id_fkey",
      columns: [t.userId],
      foreignColumns: [users.id],
    }).onDelete("cascade"),
    primaryKey({ name: "item_users_pkey", columns: [t.itemId, t.userId] }),
    index("item_users_user_idx").on(t.userId),
  ],
);

export const needs = pgTable(
  "needs",
  {
    id: id(),
    grade: text().notNull(),
    subject: text(),
    area: text(),
    content: text().notNull(),
    email: text(),
    browserId: uuid().notNull(),
    createdAt: createdAt(),
    seenAt: time(),
    seenByName: text(),
  },
  (t) => [
    check("needs_grade_check", oneOf(t.grade, ["mam-non", "tieu-hoc", "thcs", "thpt"])),
    check("needs_content_check", sql`char_length(${t.content}) between 1 and 2000`),
    check("needs_subject_or_area", sql`num_nonnulls(${t.subject}, ${t.area}) = 1`),
    index("needs_browser_idx").on(t.browserId, t.createdAt),
    index("needs_unseen_idx").on(t.createdAt.desc().nullsFirst()).where(sql`${t.seenAt} is null`),
  ],
);
