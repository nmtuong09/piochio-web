// Thêm một thành viên nhóm: pnpm member:add email@cua.ho "Tên hiển thị"
// Email nằm trong database, không ghi vào git.
import process from "node:process";
import { createDb } from "../packages/adapters/src/index.ts";

const [email = "", name = ""] = process.argv.slice(2);
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name.trim()) {
  console.error('Cách dùng: pnpm member:add email@cua.ho "Tên hiển thị"');
  process.exit(1);
}
const db = createDb(process.env.DATABASE_URL ?? "", { max: 1 });
try {
  await db.$client.query(
    `insert into members (email, name) values ($1, $2)
     on conflict (email) do update set name = excluded.name`,
    [email.toLowerCase(), name.trim()],
  );
  console.info(`Đã ghi thành viên "${name.trim()}".`);
} finally {
  await db.$client.end();
}
