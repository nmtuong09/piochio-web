import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { createdAt, id, oneOf, time } from "./common.ts";
import { files } from "./files.ts";

export const posts = pgTable(
  "posts",
  {
    id: id(),
    slug: text().notNull(),
    title: text().notNull().default(""),
    summary: text().notNull().default(""),
    category: text({ enum: ["huong-dan", "day-hoc-voi-ai", "tin-piochio"] }),
    coverFileId: uuid(),
    body: jsonb().notNull().default(sql`'{"type":"doc","content":[]}'`),
    hasAiContent: boolean().notNull().default(false),
    authorName: text().notNull().default("Nhóm Piochio"),
    status: text({ enum: ["draft", "published", "hidden"] })
      .notNull()
      .default("draft"),
    version: integer().notNull().default(1),
    publishedAt: time(),
    createdAt: createdAt(),
    updatedAt: createdAt(),
  },
  (t) => [
    unique("posts_slug_key").on(t.slug),
    check("posts_slug_check", sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
    check("posts_title_check", sql`char_length(${t.title}) <= 100`),
    check("posts_summary_check", sql`char_length(${t.summary}) <= 160`),
    check(
      "posts_category_check",
      oneOf(t.category, ["huong-dan", "day-hoc-voi-ai", "tin-piochio"]),
    ),
    check("posts_status_check", oneOf(t.status, ["draft", "published", "hidden"])),
    foreignKey({
      name: "posts_cover_file_id_fkey",
      columns: [t.coverFileId],
      foreignColumns: [files.id],
    }).onDelete("restrict"),
    check(
      "posts_published",
      sql`${t.status} <> 'published' or (${t.title} <> '' and ${t.category} is not null and ${t.publishedAt} is not null)`,
    ),
    index("posts_newest_idx")
      .on(t.publishedAt.desc().nullsFirst())
      .where(sql`${t.status} = 'published'`),
  ],
);
