/** Hàng đợi việc nền bằng pg-boss, nằm ở schema `pgboss` của PostgreSQL. */
import { sql } from "drizzle-orm";
import { fromDrizzle, PgBoss } from "pg-boss";
import type { Tx } from "../db/client.ts";
import type { Email } from "../email/outbox.ts";

export type Jobs = {
  "email.send": Email;
  "email.review-notice": { publicationId: string; token: string };
  "video.storyboard": { jobId: string };
  "video.render": { jobId: string };
};

export const CRONS = {
  "cron.minutely": "* * * * *",
  "cron.hourly": "0 * * * *",
  "cron.daily": "0 3 * * *",
} as const;

const DEAD = "email.failed";
const RETRY = { retryLimit: 5, retryDelay: 30, retryBackoff: true, deadLetter: DEAD };

export type Queue = PgBoss;

/** `web` chỉ gửi việc vào; `worker` nhận việc và chạy việc theo giờ. */
export async function startQueue(url: string, role: "web" | "worker"): Promise<Queue> {
  const boss = new PgBoss({
    connectionString: url,
    schema: "pgboss",
    createSchema: false,
    max: role === "web" ? 3 : 5,
    supervise: role === "worker",
    schedule: role === "worker",
  });
  boss.on("error", (error) => console.error("Hàng đợi lỗi:", error.name));
  await boss.start();
  await boss.createQueue(DEAD);
  await boss.createQueue("email.send", RETRY);
  await boss.createQueue("email.review-notice", RETRY);
  // Phim lỗi thì báo hỏng và trả lượt, chỉ chạy lại một lần khi worker chết giữa chừng.
  await boss.createQueue("video.storyboard", { retryLimit: 1 });
  await boss.createQueue("video.render", { retryLimit: 1, expireInSeconds: 3 * 3600 });
  for (const name of Object.keys(CRONS)) await boss.createQueue(name);
  return boss;
}

/** Truyền `tx` thì việc nền mất theo khi giao dịch bị hủy. */
export async function enqueue<Name extends keyof Jobs>(
  queue: Queue,
  name: Name,
  data: Jobs[Name],
  tx?: Tx,
) {
  await queue.send(name, data, tx ? { db: fromDrizzle(tx, sql) } : {});
}
