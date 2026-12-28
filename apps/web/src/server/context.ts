/** Nơi nối web với database, kho file và email. */
import "server-only";
import { resolve } from "node:path";
import { createDb, localFileStore, outboxEmailSender } from "@piochio/adapters";
import { readEnv } from "@/env";

function build() {
  const env = readEnv();
  const data = resolve(process.cwd(), "../..", env.DATA_DIR);
  return {
    env,
    db: createDb(env.DATABASE_URL),
    files: localFileStore(resolve(data, "files")),
    email: outboxEmailSender(resolve(data, "outbox")),
    clock: { now: () => new Date() },
  };
}

// Giữ một kết nối khi Next nạp lại module lúc phát triển.
const holder = globalThis as typeof globalThis & { piochio?: ReturnType<typeof build> };

export function server() {
  holder.piochio ??= build();
  return holder.piochio;
}
