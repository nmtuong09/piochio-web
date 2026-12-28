import { sql } from "drizzle-orm";
import { bigint, check, pgTable, text, unique } from "drizzle-orm/pg-core";
import { createdAt, id, oneOf } from "./common.ts";

export const files = pgTable(
  "files",
  {
    id: id(),
    storageKey: text().notNull(),
    kind: text({ enum: ["image", "document", "app_html", "video", "subtitle"] }).notNull(),
    originalName: text().notNull(),
    mime: text().notNull(),
    sizeBytes: bigint({ mode: "number" }).notNull(),
    sha256: text().notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    unique("files_storage_key_key").on(t.storageKey),
    check(
      "files_kind_check",
      oneOf(t.kind, ["image", "document", "app_html", "video", "subtitle"]),
    ),
    check("files_size_bytes_check", sql`${t.sizeBytes} > 0`),
    check("files_sha256_check", sql`${t.sha256} ~ '^[0-9a-f]{64}$'`),
  ],
);
