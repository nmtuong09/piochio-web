// Cho hoặc bỏ quyền xem khu Quản trị: pnpm admin:set email@cua.ho [bo]
// Quyền này không cấp được trên web.
import process from "node:process";
import { createDb, setAdmin } from "../packages/adapters/src/index.ts";

const [email = "", action = "cho"] = process.argv.slice(2);
if (!email.includes("@") || !["cho", "bo"].includes(action)) {
  console.error("Cách dùng: pnpm admin:set email@cua.ho      (bỏ quyền: thêm chữ bo ở cuối)");
  process.exit(1);
}
const db = createDb(process.env.DATABASE_URL ?? "", { max: 1 });
const name = await setAdmin(db, email, action === "cho");
await db.$client.end();
if (!name) {
  console.error("Email này không có trong danh sách thành viên. Thêm bằng `pnpm member:add`.");
  process.exit(1);
}
console.info(action === "cho" ? `${name} xem được khu Quản trị.` : `Đã bỏ quyền của ${name}.`);
