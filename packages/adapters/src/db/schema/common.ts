/** Mảnh dùng chung cho schema. Tên ràng buộc đặt đúng theo tên PostgreSQL sinh từ bản thiết kế. */
import { type SQL, type SQLWrapper, sql } from "drizzle-orm";
import { timestamp, uuid } from "drizzle-orm/pg-core";

export const id = () => uuid().primaryKey().default(sql`uuidv7()`);
export const time = () => timestamp({ withTimezone: true });
export const createdAt = () => time().notNull().defaultNow();

const quote = (values: readonly string[]) => values.map((value) => `'${value}'`).join(", ");

export const oneOf = (column: SQLWrapper, values: readonly string[]): SQL =>
  sql`${column} in (${sql.raw(quote(values))})`;

export const emptyTextArray = sql`'{}'`;
