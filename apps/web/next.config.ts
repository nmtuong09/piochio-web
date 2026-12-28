import { existsSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_SERVER } from "next/constants";
import { readEnv } from "./src/env.ts";

// Một file .env duy nhất ở gốc repo. Biến đã có sẵn trong môi trường thì giữ nguyên.
const envFile = resolve(process.cwd(), "../../.env");
if (existsSync(envFile)) process.loadEnvFile(envFile);

const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Ô xem trước của Zalo, Facebook chỉ đọc thẻ trong <head>: không gửi thẻ muộn cho ai cả.
  htmlLimitedBots: /.*/,
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"] } },
  },
};

export default function nextConfig(phase: string): NextConfig {
  // Chạy server mà thiếu biến thì dừng ngay. Build không cần khóa bí mật nào.
  if (phase === PHASE_DEVELOPMENT_SERVER || phase === PHASE_PRODUCTION_SERVER) {
    try {
      readEnv(phase === PHASE_PRODUCTION_SERVER);
    } catch (error) {
      console.error(error instanceof Error ? error.message : error);
      process.exit(1);
    }
  }
  return config;
}
