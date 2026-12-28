import { fileURLToPath } from "node:url";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { Client } from "pg";

/**
 * Chạy bằng tài khoản `piochio_migrate`, không chạy lúc web khởi động.
 * Không dùng bộ chạy sẵn của Drizzle: nó đòi quyền tạo schema, tài khoản này không có (quyen.sql).
 */
export async function runMigrations(url: string) {
  const folder = fileURLToPath(new URL("./migrations", import.meta.url));
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await client.query("begin");
    await client.query("select pg_advisory_xact_lock(hashtext('migrations'))");
    await client.query(
      "create table if not exists public.migrations (hash text primary key, created_at bigint not null)",
    );
    const done = await client.query("select max(created_at) as last from public.migrations");
    const last = Number(done.rows[0]?.last ?? 0);
    for (const migration of readMigrationFiles({ migrationsFolder: folder })) {
      if (migration.folderMillis <= last) continue;
      for (const statement of migration.sql) await client.query(statement);
      await client.query("insert into public.migrations (hash, created_at) values ($1, $2)", [
        migration.hash,
        migration.folderMillis,
      ]);
    }
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    await client.end();
  }
}
