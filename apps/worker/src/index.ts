/** Tiến trình việc nền: gửi email, việc theo giờ và theo ngày (thiết kế kiến trúc mục 9). */
import { resolve } from "node:path";
import {
  CRONS,
  createDb,
  deleteExpired,
  expireAiReservations,
  type Jobs,
  localFileStore,
  outboxEmailSender,
  sendReviewNotice,
  startQueue,
} from "@piochio/adapters";
import { readEnv } from "./env.ts";

async function main() {
  const env = readEnv();
  if (env.EMAIL_DRIVER !== "outbox") {
    throw new Error("Chưa làm gửi email qua SMTP. Đặt EMAIL_DRIVER=outbox.");
  }
  const data = resolve(import.meta.dirname, "../../..", env.DATA_DIR);
  const db = createDb(env.DATABASE_URL, { max: 5 });
  const files = localFileStore(resolve(data, "files"));
  const email = outboxEmailSender(resolve(data, "outbox"));
  const queue = await startQueue(env.DATABASE_URL, "worker");

  await queue.work<Jobs["email.send"]>("email.send", async (jobs) => {
    for (const job of jobs) await email.send(job.data);
  });
  await queue.work<Jobs["email.review-notice"]>("email.review-notice", async (jobs) => {
    for (const job of jobs) await sendReviewNotice(db, email, env.APP_ORIGIN, job.data);
  });

  await queue.work("cron.minutely", async () => expireAiReservations(db));
  // Nhắc báo cáo quá 48 giờ làm cùng phần báo cáo (G10.2).
  await queue.work("cron.hourly", async () => {});
  await queue.work("cron.daily", async () => deleteExpired(db, files));
  for (const [name, cron] of Object.entries(CRONS)) {
    await queue.schedule(name, cron, {}, { tz: "Asia/Ho_Chi_Minh" });
  }
  console.info("Worker đang chạy.");

  const stop = async () => {
    await queue.stop();
    await db.$client.end();
  };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
