import { sql } from "drizzle-orm";
import { check, foreignKey, index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { posts } from "./blog.ts";
import { items } from "./catalog.ts";
import { createdAt, id, time } from "./common.ts";

export const publications = pgTable(
  "publications",
  {
    id: id(),
    itemId: uuid(),
    postId: uuid(),
    publishedByName: text().notNull(),
    reviewerName: text().notNull(),
    rightsConfirmedByName: text().notNull(),
    rightsConfirmedAt: time().notNull(),
    publishedAt: createdAt(),
  },
  (t) => [
    foreignKey({
      name: "publications_item_id_fkey",
      columns: [t.itemId],
      foreignColumns: [items.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "publications_post_id_fkey",
      columns: [t.postId],
      foreignColumns: [posts.id],
    }).onDelete("cascade"),
    check("publications_one_target", sql`num_nonnulls(${t.itemId}, ${t.postId}) = 1`),
    // BR-03: người xem lại khác người đăng.
    check("publications_other_reviewer", sql`${t.reviewerName} <> ${t.publishedByName}`),
    index("publications_item_idx").on(t.itemId, t.publishedAt.desc().nullsFirst()),
    index("publications_post_idx").on(t.postId, t.publishedAt.desc().nullsFirst()),
  ],
);

export const reviewTokens = pgTable(
  "review_tokens",
  {
    tokenHash: text().primaryKey(),
    publicationId: uuid().notNull(),
    expiresAt: time().notNull(),
    usedAt: time(),
  },
  (t) => [
    foreignKey({
      name: "review_tokens_publication_id_fkey",
      columns: [t.publicationId],
      foreignColumns: [publications.id],
    }).onDelete("cascade"),
  ],
);
