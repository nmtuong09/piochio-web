/** Tiến trình việc nền: gửi email, làm phim, việc theo giờ và theo ngày (thiết kế kiến trúc mục 9). */
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import {
  CRONS,
  communityUnitOfWork,
  createDb,
  deleteExpired,
  expireAiReservations,
  failStuckVideos,
  type Jobs,
  localFileStore,
  mockVideoMaker,
  outboxEmailSender,
  sendReviewNotice,
  startQueue,
  videoUnitOfWork,
} from "@piochio/adapters";
import { remindReports, renderVideo, writeStoryboard } from "@piochio/core";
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

  // Phim: một việc một lúc (pg-boss lấy từng việc).
  const videos = {
    uow: videoUnitOfWork(db, async () => queue),
    clock: { now: () => new Date() },
    monthlyBudgetVnd: env.AI_MONTHLY_BUDGET_VND,
    maker: mockVideoMaker(),
    files,
    hash: (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex"),
    appOrigin: env.APP_ORIGIN,
  };
  // Tắt làm phim thì việc nằm yên trong hàng đợi, không dựng, không tốn tiền, không gửi thư.
  if (env.VIDEO_MAKER) {
    await queue.work<Jobs["video.storyboard"]>("video.storyboard", async (jobs) => {
      for (const job of jobs) await writeStoryboard(videos)(job.data.jobId);
    });
    await queue.work<Jobs["video.render"]>("video.render", async (jobs) => {
      for (const job of jobs) await renderVideo(videos)(job.data.jobId);
    });
  }
  await queue.work("cron.minutely", async () => {
    await expireAiReservations(db);
    if (env.VIDEO_MAKER) await failStuckVideos(db, async () => queue, env.APP_ORIGIN);
  });
  const reports = {
    uow: communityUnitOfWork(db, async () => queue),
    clock: { now: () => new Date() },
    teamEmail: env.TEAM_EMAIL,
    appOrigin: env.APP_ORIGIN,
  };
  await queue.work("cron.hourly", async () => {
    await remindReports(reports)();
  });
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
