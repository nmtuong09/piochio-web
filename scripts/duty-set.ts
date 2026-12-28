/** Phân công người trực báo cáo một tuần: `pnpm duty:set <thứ Hai, dạng 2027-01-04> <email>`. */
import process from "node:process";
import { createDb, setDutyWeek } from "../packages/adapters/src/index.ts";

const [week = "", email = ""] = process.argv.slice(2);
const day = new Date(`${week}T00:00:00Z`);
if (
  !/^\d{4}-\d{2}-\d{2}$/.test(week) ||
  Number.isNaN(day.getTime()) ||
  day.getUTCDay() !== 1 ||
  !email
) {
  console.error("Cách dùng: pnpm duty:set <ngày thứ Hai, dạng 2027-01-04> <email thành viên>");
  process.exit(1);
}
const db = createDb(process.env.DATABASE_URL ?? "", { max: 1 });
const name = await setDutyWeek(db, week, email);
await db.$client.end();
if (!name) {
  console.error("Email này không có trong danh sách thành viên. Thêm bằng `pnpm member:add`.");
  process.exit(1);
}
console.info(`Tuần từ ${week}: ${name} trực.`);
