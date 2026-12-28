/**
 * Thêm ứng dụng thử gọi AI (docs/ung-dung-thu/ai.html) thành một mục Nháp, không đụng dữ liệu khác.
 * Chỉ chạy với database trên máy này. Chạy: `pnpm ai-demo:add`.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";
import { createDb, localFileStore } from "../packages/adapters/src/index.ts";
import { searchText } from "../packages/core/src/index.ts";

export const DEMO_SLUG = "ung-dung-thu-ai";
const url = process.env.DATABASE_URL ?? "";
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
  throw new Error("Chỉ thêm ứng dụng thử vào database trên máy này.");
}
const db = createDb(url, { max: 1 });
const exists = await db.$client.query("select 1 from items where slug = $1", [DEMO_SLUG]);
if (exists.rowCount === 0) {
  const bytes = readFileSync("docs/ung-dung-thu/ai.html");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const key = `mau/${DEMO_SLUG}-${sha256.slice(0, 12)}.html`;
  await localFileStore(resolve(process.env.DATA_DIR || ".data", "files")).put(key, bytes);
  const file = await db.$client.query(
    `insert into files (storage_key, kind, original_name, mime, size_bytes, sha256)
     values ($1, 'app_html', 'ai.html', 'text/html', $2, $3)
     on conflict (storage_key) do update set storage_key = excluded.storage_key returning id`,
    [key, bytes.length, sha256],
  );
  const title = "[Mẫu] Ứng dụng thử gọi AI";
  const summary = "Thử đường gọi AI từ ứng dụng chạy trong khung.";
  await db.$client.query(
    `insert into items (slug, type, app_group, title, summary, search_text, launch_kind, file_id,
       calls_ai, ai_tool_key, ai_gateway_confirmed, status)
     values ($1, 'app', 'game', $2, $3, $4, 'file', $5, true, 'demo', true, 'draft')`,
    [DEMO_SLUG, title, summary, searchText(title, summary), file.rows[0].id],
  );
}
await db.$client.end();
console.info(`Ứng dụng thử: /cho/${DEMO_SLUG}/mo (mục Nháp, đăng nhập bằng tài khoản nhóm).`);
