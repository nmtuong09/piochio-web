import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema/index.ts";

export function createDb(url: string, options: { max?: number } = {}) {
  const pool = new Pool({ connectionString: url, max: options.max ?? 10, statement_timeout: 5000 });
  // Kết nối rảnh bị ngắt (database khởi động lại) không được làm sập tiến trình.
  pool.on("error", (error) => console.error("Mất kết nối database:", error.message));
  return drizzle({ client: pool, schema, casing: "snake_case" });
}

export type Db = ReturnType<typeof createDb>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
