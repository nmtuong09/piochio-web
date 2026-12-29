/** Gửi một thư thử theo cấu hình trong `.env`: `pnpm email:thu <địa chỉ nhận>`. */
import process from "node:process";
import { emailSender } from "../packages/adapters/src/index.ts";
import { parseEnv, workerEnvSchema } from "../packages/contracts/src/index.ts";

const to = process.argv[2] ?? "";
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
  console.error("Cách dùng: pnpm email:thu <địa chỉ nhận>");
  process.exit(1);
}
const env = parseEnv(workerEnvSchema, process.env, false);
if (env.EMAIL_DRIVER !== "smtp") {
  console.error("EMAIL_DRIVER đang là outbox nên không gửi đi đâu. Đặt smtp rồi chạy lại.");
  process.exit(1);
}
await emailSender(env, "").send({
  to,
  subject: "Thư thử của Piochio",
  text: "Nhận được thư này nghĩa là trang gửi email được.",
});
console.info("Đã gửi. Kiểm tra hộp thư, kể cả mục thư rác.");
