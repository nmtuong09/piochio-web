import { readEnv } from "./env.ts";

try {
  readEnv();
  console.info("Worker đã đọc đủ cấu hình. Chưa có việc nền nào, hàng đợi làm ở G3.4.");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
