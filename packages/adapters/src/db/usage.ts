import type { UsageTx, UsageUnitOfWork } from "@piochio/core";
import { and, eq, sql } from "drizzle-orm";
import type { Db, Tx } from "./client.ts";
import { items, itemUsers, usageEvents } from "./schema/index.ts";
import { unitOfWork } from "./unit-of-work.ts";

const repos = (tx: Tx): UsageTx => ({
  items: {
    async isPublished(itemId) {
      const rows = await tx
        .select({ id: items.id })
        .from(items)
        .where(and(eq(items.id, itemId), eq(items.status, "published")));
      return rows.length > 0;
    },
    async addUse(itemId) {
      await tx
        .update(items)
        .set({ useCount: sql`${items.useCount} + 1` })
        .where(eq(items.id, itemId));
    },
  },
  usage: {
    async add(event) {
      const rows = await tx
        .insert(usageEvents)
        .values(event)
        .onConflictDoNothing()
        .returning({ itemId: usageEvents.itemId });
      return rows.length > 0;
    },
    async addItemUser(itemId, userId) {
      await tx.insert(itemUsers).values({ itemId, userId }).onConflictDoNothing();
    },
  },
});

export const usageUnitOfWork = (db: Db): UsageUnitOfWork => unitOfWork(db, repos);
