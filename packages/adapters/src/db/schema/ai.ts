import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  smallint,
  text,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { createdAt, id, oneOf, time } from "./common.ts";
import { files } from "./files.ts";
import { users } from "./identity.ts";

const VIDEO_STATUSES = [
  "storyboarding",
  "waiting_review",
  "rendering",
  "revising",
  "done",
  "failed",
  "cancelled",
] as const;

export const videoJobs = pgTable(
  "video_jobs",
  {
    id: id(),
    userId: uuid().notNull(),
    title: text().notNull(),
    brief: text().notNull(),
    options: jsonb().notNull(),
    storyboard: jsonb(),
    skipReview: boolean().notNull().default(false),
    status: text({ enum: VIDEO_STATUSES }).notNull().default("storyboarding"),
    weekStart: date().notNull(),
    revisionNote: text(),
    revisionCount: smallint().notNull().default(0),
    outputFileId: uuid(),
    subtitleFileId: uuid(),
    errorCode: text(),
    createdAt: createdAt(),
    finishedAt: time(),
    expiresAt: time(),
  },
  (t) => [
    foreignKey({
      name: "video_jobs_user_id_fkey",
      columns: [t.userId],
      foreignColumns: [users.id],
    }).onDelete("cascade"),
    check("video_jobs_title_check", sql`char_length(${t.title}) between 1 and 100`),
    check("video_jobs_brief_check", sql`char_length(${t.brief}) between 1 and 4000`),
    check("video_jobs_status_check", oneOf(t.status, VIDEO_STATUSES)),
    check("video_jobs_revision_count_check", sql`${t.revisionCount} between 0 and 1`),
    foreignKey({
      name: "video_jobs_output_file_id_fkey",
      columns: [t.outputFileId],
      foreignColumns: [files.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "video_jobs_subtitle_file_id_fkey",
      columns: [t.subtitleFileId],
      foreignColumns: [files.id],
    }).onDelete("restrict"),
    check(
      "video_jobs_done",
      sql`${t.status} <> 'done' or (${t.outputFileId} is not null and ${t.expiresAt} is not null)`,
    ),
    // BR-15: mỗi tài khoản một phim đang làm.
    uniqueIndex("video_jobs_one_active_idx")
      .on(t.userId)
      .where(sql`${t.status} in ('storyboarding','waiting_review','rendering','revising')`),
    index("video_jobs_week_idx").on(t.userId, t.weekStart),
    index("video_jobs_expire_idx").on(t.expiresAt).where(sql`${t.status} = 'done'`),
  ],
);

export const aiRequests = pgTable(
  "ai_requests",
  {
    id: id(),
    userId: uuid(),
    idempotencyKey: uuid().notNull(),
    toolKey: text().notNull(),
    usesCredit: boolean().notNull().default(true),
    videoJobId: uuid(),
    status: text({ enum: ["reserved", "succeeded", "failed", "expired"] }).notNull(),
    weekStart: date().notNull(),
    day: date().notNull(),
    reservedVnd: integer().notNull(),
    actualVnd: integer(),
    providerModel: text(),
    errorCode: text(),
    createdAt: createdAt(),
    settledAt: time(),
  },
  (t) => [
    foreignKey({
      name: "ai_requests_user_id_fkey",
      columns: [t.userId],
      foreignColumns: [users.id],
    }).onDelete("set null"),
    foreignKey({
      name: "ai_requests_video_fk",
      columns: [t.videoJobId],
      foreignColumns: [videoJobs.id],
    }).onDelete("set null"),
    check(
      "ai_requests_status_check",
      oneOf(t.status, ["reserved", "succeeded", "failed", "expired"]),
    ),
    check("ai_requests_reserved_vnd_check", sql`${t.reservedVnd} >= 0`),
    check("ai_requests_actual_vnd_check", sql`${t.actualVnd} >= 0`),
    check("ai_requests_settled", sql`(${t.status} = 'reserved') = (${t.settledAt} is null)`),
    check("ai_requests_cost", sql`${t.status} = 'reserved' or ${t.actualVnd} is not null`),
    unique("ai_requests_user_id_idempotency_key_key").on(t.userId, t.idempotencyKey),
    index("ai_requests_credit_idx")
      .on(t.userId, t.weekStart)
      .where(sql`${t.usesCredit} and ${t.status} in ('reserved','succeeded')`),
    // "include (reserved_vnd, actual_vnd, status)" viết tay trong migration.
    index("ai_requests_day_idx").on(t.day),
    index("ai_requests_open_idx").on(t.createdAt).where(sql`${t.status} = 'reserved'`),
  ],
);
