import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

if (existsSync(".env")) {
  console.info(".env đã có, giữ nguyên.");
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
