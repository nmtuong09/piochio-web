import { sql } from "drizzle-orm";
import type { Db } from "./client.ts";
import { rateCounters } from "./schema/index.ts";

/** Đếm theo cửa sổ cố định. Trả `retryAt` khi đã quá `max`. */
export async function hitRateLimit(
  db: Db,
  { key, max, windowSeconds, now }: { key: string; max: number; windowSeconds: number; now: Date },
): Promise<{ allowed: true } | { allowed: false; retryAt: Date }> {
  const size = windowSeconds * 1000;
  const windowStart = new Date(Math.floor(now.getTime() / size) * size);
  const [row] = await db
    .insert(rateCounters)
    .values({ key, windowStart })
    .onConflictDoUpdate({
      target: [rateCounters.key, rateCounters.windowStart],
      set: { hits: sql`${rateCounters.hits} + 1` },
    })
    .returning({ hits: rateCounters.hits });
  if (row && row.hits <= max) return { allowed: true };
  return { allowed: false, retryAt: new Date(windowStart.getTime() + size) };
}
