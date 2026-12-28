import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";

if (existsSync(".env")) {
  // .env tạo từ giai đoạn trước thiếu biến của app-host: thêm vào, giữ nguyên phần còn lại.
  const text = readFileSync(".env", "utf8");
  const password = /^APP_HOST_DATABASE_URL=postgres:\/\/piochio_app_host:([^@\s]+)@/m.exec(
    text,
  )?.[1];
  if (!/^APP_HOST_DB_PASSWORD=/m.test(text) && password) {
    appendFileSync(".env", `\nAPP_HOST_DB_PASSWORD=${password}\n`);
    console.info(".env đã có, thêm APP_HOST_DB_PASSWORD.");
  } else {
    console.info(".env đã có, giữ nguyên.");
  }
} else {
  const values = new Map<string, string>();
  const text = readFileSync(".env.example", "utf8").replace(/__([A-Z_]+)__/g, (_, name: string) => {
    const value = values.get(name) ?? randomBytes(32).toString("hex");
    values.set(name, value);
    return value;
  });
  writeFileSync(".env", text, { flag: "wx" });
  console.info("Đã tạo .env.");
}
