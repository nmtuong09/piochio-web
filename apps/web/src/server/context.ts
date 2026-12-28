/** Nơi nối web với database, kho file và email. */
import "server-only";
import { resolve } from "node:path";
import { createDb, localFileStore, type Queue, startQueue } from "@piochio/adapters";
import { readEnv } from "@/env";

function build() {
  const env = readEnv();
  const data = resolve(/* turbopackIgnore: true */ process.cwd(), "../..", env.DATA_DIR);
  return {
    env,
    db: createDb(env.DATABASE_URL),
    files: localFileStore(resolve(data, "files")),
    clock: { now: () => new Date() },
  };
}

// Giữ một kết nối khi Next nạp lại module lúc phát triển.
const holder = globalThis as typeof globalThis & { piochio?: ReturnType<typeof build> };

export function server() {
  holder.piochio ??= build();
  return holder.piochio;
}

const queues = globalThis as typeof globalThis & { piochioQueue?: Promise<Queue> | undefined };

/** Mở lúc cần gửi việc đầu tiên. Mở hỏng thì lần sau thử lại. */
export function queue() {
  queues.piochioQueue ??= startQueue(server().env.DATABASE_URL, "web").catch((error) => {
    queues.piochioQueue = undefined;
    throw error;
  });
  return queues.piochioQueue;
}
