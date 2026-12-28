/** Ghi nhu cầu và đánh dấu đã xem. */
import type { NeedsUnitOfWork } from "@piochio/core";
import { and, eq, gte, sql } from "drizzle-orm";
import type { Db } from "./client.ts";
import { needs } from "./schema/index.ts";
import { unitOfWork } from "./unit-of-work.ts";

export const needsUnitOfWork = (db: Db): NeedsUnitOfWork =>
  unitOfWork(db, (tx) => ({
    async lockSent(browserId, since) {
      // Không khóa thì bốn lần gửi cùng lúc đều đọc thấy 0 lần.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`need:${browserId}`}))`);
      const rows = await tx
        .select({ at: needs.createdAt })
        .from(needs)
        .where(and(eq(needs.browserId, browserId), gte(needs.createdAt, since)));
      return rows.map((row) => row.at);
    },
    async add(need) {
      await tx.insert(needs).values(need);
    },
    async markSeen(id, by, at) {
      const rows = await tx
        .update(needs)
        .set({
          seenAt: sql`coalesce(${needs.seenAt}, ${at})`,
          seenByName: sql`coalesce(${needs.seenByName}, ${by})`,
        })
        .where(eq(needs.id, id))
        .returning({ id: needs.id });
      return rows.length > 0;
    },
  }));
