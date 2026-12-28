import { integer, pgTable, primaryKey, text } from "drizzle-orm/pg-core";
import { time } from "./common.ts";

// "unlogged" viết tay trong migration.
export const rateCounters = pgTable(
  "rate_counters",
  { key: text().notNull(), windowStart: time().notNull(), hits: integer().notNull().default(1) },
  (t) => [primaryKey({ name: "rate_counters_pkey", columns: [t.key, t.windowStart] })],
);
