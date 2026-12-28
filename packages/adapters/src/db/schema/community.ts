import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  pgTable,
  smallint,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { posts } from "./blog.ts";
import { items } from "./catalog.ts";
import { createdAt, id, oneOf, time } from "./common.ts";
import { users } from "./identity.ts";

export const comments = pgTable(
  "comments",
  {
    id: id(),
    postId: uuid().notNull(),
    userId: uuid(),
    content: text().notNull(),
    status: text({ enum: ["visible", "hidden", "deleted"] })
      .notNull()
      .default("visible"),
    createdAt: createdAt(),
    updatedAt: createdAt(),
  },
  (t) => [
    foreignKey({
      name: "comments_post_id_fkey",
      columns: [t.postId],
      foreignColumns: [posts.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "comments_user_id_fkey",
      columns: [t.userId],
      foreignColumns: [users.id],
    }).onDelete("set null"),
    check("comments_content_check", sql`char_length(${t.content}) between 1 and 1000`),
    check("comments_status_check", oneOf(t.status, ["visible", "hidden", "deleted"])),
    index("comments_post_idx").on(t.postId, t.createdAt).where(sql`${t.status} = 'visible'`),
  ],
);

export const reports = pgTable(
  "reports",
  {
    id: id(),
    userId: uuid(),
    itemId: uuid(),
    commentId: uuid(),
    reason: text({
      enum: ["copyright", "wrong_knowledge", "not_for_children", "broken"],
    }).notNull(),
    note: text().notNull().default(""),
    /** Chữ của bình luận lúc bị báo cáo, vì người viết sửa được sau đó. */
    reportedText: text(),
    createdAt: createdAt(),
    decision: text({ enum: ["hidden", "kept"] }),
    decisionNote: text(),
    decidedByName: text(),
    decidedAt: time(),
    remindedAt: time(),
  },
  (t) => [
    foreignKey({
      name: "reports_user_id_fkey",
      columns: [t.userId],
      foreignColumns: [users.id],
    }).onDelete("set null"),
    foreignKey({
      name: "reports_item_id_fkey",
      columns: [t.itemId],
      foreignColumns: [items.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "reports_comment_id_fkey",
      columns: [t.commentId],
      foreignColumns: [comments.id],
    }).onDelete("cascade"),
    check(
      "reports_reason_check",
      oneOf(t.reason, ["copyright", "wrong_knowledge", "not_for_children", "broken"]),
    ),
    check("reports_note_check", sql`char_length(${t.note}) <= 1000`),
    check("reports_decision_check", oneOf(t.decision, ["hidden", "kept"])),
    check("reports_one_target", sql`num_nonnulls(${t.itemId}, ${t.commentId}) = 1`),
    check(
      "reports_decided",
      sql`(${t.decision} is null and ${t.decidedAt} is null) or
          (${t.decision} is not null and ${t.decidedAt} is not null and ${t.decidedByName} is not null and coalesce(${t.decisionNote},'') <> '')`,
    ),
    unique("reports_user_id_item_id_key").on(t.userId, t.itemId),
    unique("reports_user_id_comment_id_key").on(t.userId, t.commentId),
    index("reports_open_idx").on(t.createdAt).where(sql`${t.decision} is null`),
  ],
);

export const ratings = pgTable(
  "ratings",
  {
    id: id(),
    itemId: uuid().notNull(),
    userId: uuid(),
    stars: smallint().notNull(),
    content: text().notNull().default(""),
    updatedAt: createdAt(),
  },
  (t) => [
    foreignKey({
      name: "ratings_item_id_fkey",
      columns: [t.itemId],
      foreignColumns: [items.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "ratings_user_id_fkey",
      columns: [t.userId],
      foreignColumns: [users.id],
    }).onDelete("set null"),
    check("ratings_stars_check", sql`${t.stars} between 1 and 5`),
    check("ratings_content_check", sql`char_length(${t.content}) <= 500`),
    unique("ratings_item_id_user_id_key").on(t.itemId, t.userId),
  ],
);
