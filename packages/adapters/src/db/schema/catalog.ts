import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { posts } from "./blog.ts";
import { createdAt, emptyTextArray, id, oneOf, time } from "./common.ts";
import { files } from "./files.ts";

export const items = pgTable(
  "items",
  {
    id: id(),
    slug: text().notNull(),
    type: text({ enum: ["app", "material", "livestream"] }).notNull(),
    appGroup: text({ enum: ["game", "lab", "ai_tool"] }),
    aiToolKey: text({ enum: ["lesson", "exam", "game-workshop", "video", "demo"] }),
    title: text().notNull().default(""),
    summary: text().notNull().default(""),
    description: text().notNull().default(""),
    grades: text().array().notNull().default(emptyTextArray),
    subjects: text().array().notNull().default(emptyTextArray),
    areas: text().array().notNull().default(emptyTextArray),
    purposes: text().array().notNull().default(emptyTextArray),
    launchKind: text({ enum: ["link", "file", "builtin"] }),
    launchUrl: text(),
    fileId: uuid(),
    guidePostId: uuid(),
    guideUrl: text(),
    hasAiContent: boolean().notNull().default(false),
    callsAi: boolean().notNull().default(false),
    aiGatewayConfirmed: boolean().notNull().default(false),
    authorName: text().notNull().default("Nhóm Piochio"),
    sourceLicense: text(),
    status: text({ enum: ["draft", "published", "hidden"] })
      .notNull()
      .default("draft"),
    useCount: integer().notNull().default(0),
    searchText: text().notNull().default(""),
    version: integer().notNull().default(1),
    publishedAt: time(),
    createdAt: createdAt(),
    updatedAt: createdAt(),
    // Thêm so với bản thiết kế: tên môn chưa được giáo viên soát, hiện nhãn "Bản thử".
    betaSubject: text(),
  },
  (t) => [
    unique("items_slug_key").on(t.slug),
    check("items_slug_check", sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
    check("items_type_check", oneOf(t.type, ["app", "material", "livestream"])),
    check("items_app_group_check", oneOf(t.appGroup, ["game", "lab", "ai_tool"])),
    check(
      "items_ai_tool_key_check",
      oneOf(t.aiToolKey, ["lesson", "exam", "game-workshop", "video", "demo"]),
    ),
    check("items_title_check", sql`char_length(${t.title}) <= 80`),
    check("items_summary_check", sql`char_length(${t.summary}) <= 160`),
    check("items_description_check", sql`char_length(${t.description}) <= 2000`),
    check("items_grades_check", sql`${t.grades} <@ array['mam-non','tieu-hoc','thcs','thpt']`),
    check("items_launch_kind_check", oneOf(t.launchKind, ["link", "file", "builtin"])),
    check("items_launch_url_check", sql`${t.launchUrl} ~ '^https://'`),
    foreignKey({
      name: "items_file_id_fkey",
      columns: [t.fileId],
      foreignColumns: [files.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "items_guide_post_fk",
      columns: [t.guidePostId],
      foreignColumns: [posts.id],
    }).onDelete("set null"),
    check("items_guide_url_check", sql`${t.guideUrl} ~ '^https://'`),
    check("items_status_check", oneOf(t.status, ["draft", "published", "hidden"])),
    check("items_use_count_check", sql`${t.useCount} >= 0`),
    check("items_group_only_app", sql`${t.appGroup} is null or ${t.type} = 'app'`),
    check("items_ai_key", sql`${t.aiToolKey} is null or ${t.callsAi}`),
    check(
      "items_calls_ai",
      sql`case ${t.appGroup} when 'ai_tool' then ${t.callsAi} when 'lab' then not ${t.callsAi} else true end`,
    ),
    check("items_material_no_ai_call", sql`${t.type} <> 'material' or not ${t.callsAi}`),
    // Nháp thiếu gì cũng lưu được, đăng thì phải đủ.
    check(
      "items_published",
      sql`${t.status} <> 'published' or (
        ${t.title} <> '' and ${t.summary} <> '' and ${t.publishedAt} is not null and ${t.launchKind} is not null and
        (${t.type} <> 'app' or ${t.appGroup} is not null) and
        (${t.launchKind} <> 'link' or ${t.launchUrl} is not null) and
        (${t.launchKind} <> 'file' or ${t.fileId} is not null) and
        (not ${t.callsAi} or (${t.aiGatewayConfirmed} and ${t.aiToolKey} is not null)))`,
    ),
    uniqueIndex("items_title_idx").on(t.title).where(sql`${t.title} <> ''`),
    index("items_popular_idx")
      .on(t.useCount.desc().nullsFirst(), t.publishedAt.desc().nullsFirst())
      .where(sql`${t.status} = 'published'`),
    index("items_newest_idx")
      .on(t.publishedAt.desc().nullsFirst())
      .where(sql`${t.status} = 'published'`),
  ],
);

export const itemImages = pgTable(
  "item_images",
  {
    itemId: uuid().notNull(),
    position: smallint().notNull(),
    fileId: uuid().notNull(),
    alt: text().notNull().default(""),
  },
  (t) => [
    foreignKey({
      name: "item_images_item_id_fkey",
      columns: [t.itemId],
      foreignColumns: [items.id],
    }).onDelete("cascade"),
    check("item_images_position_check", sql`${t.position} between 1 and 5`),
    foreignKey({
      name: "item_images_file_id_fkey",
      columns: [t.fileId],
      foreignColumns: [files.id],
    }).onDelete("restrict"),
    primaryKey({ name: "item_images_pkey", columns: [t.itemId, t.position] }),
  ],
);

export const experiments = pgTable(
  "experiments",
  {
    id: id(),
    itemId: uuid().notNull(),
    slug: text().notNull(),
    name: text().notNull(),
    subject: text().notNull(),
    question: text().notNull(),
    adjustable: text().notNull(),
    imageFileId: uuid(),
    position: smallint().notNull(),
  },
  (t) => [
    foreignKey({
      name: "experiments_item_id_fkey",
      columns: [t.itemId],
      foreignColumns: [items.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "experiments_image_file_id_fkey",
      columns: [t.imageFileId],
      foreignColumns: [files.id],
    }).onDelete("restrict"),
    unique("experiments_item_id_slug_key").on(t.itemId, t.slug),
    // "deferrable initially deferred" viết tay trong migration.
    unique("experiments_item_id_position_key").on(t.itemId, t.position),
    index("experiments_subject_idx").on(t.subject),
  ],
);
