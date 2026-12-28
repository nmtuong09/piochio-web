import { randomUUID } from "node:crypto";
import type { VideoStatus } from "@piochio/contracts";
import { filmFailedMail, type VideoJob, type VideoTx, type VideoUnitOfWork } from "@piochio/core";
import { and, desc, eq, gte, inArray, notInArray, or, sql } from "drizzle-orm";
import { enqueue, type Queue } from "../jobs/queue.ts";
import { aiRepos } from "./ai.ts";
import type { Db, Tx } from "./client.ts";
import { aiRequests, files, users, videoJobs } from "./schema/index.ts";
import { unitOfWork } from "./unit-of-work.ts";

const ACTIVE: VideoStatus[] = ["storyboarding", "waiting_review", "rendering", "revising"];

const toJob = (row: typeof videoJobs.$inferSelect): VideoJob => ({
  ...row,
  options: row.options as VideoJob["options"],
  scenes: (row.storyboard ?? []) as VideoJob["scenes"],
});

const repos = (tx: Tx, queue: () => Promise<Queue>): VideoTx => ({
  ...aiRepos(tx),
  videos: {
    async lock(id) {
      const [row] = await tx.select().from(videoJobs).where(eq(videoJobs.id, id)).for("update");
      return row && toJob(row);
    },
    async add({ at, options, ...job }) {
      const [row] = await tx
        .insert(videoJobs)
        .values({ ...job, options, skipReview: !options.duyet, createdAt: at })
        .returning({ id: videoJobs.id });
      if (!row) throw new Error("Không thêm được phim");
      return row.id;
    },
    async save(id, { scenes, ...patch }) {
      await tx
        .update(videoJobs)
        .set({ ...patch, ...(scenes && { storyboard: scenes }) })
        .where(eq(videoJobs.id, id));
    },
    async counts(userId, weekStart) {
      const mine = await tx
        .select({ status: videoJobs.status, weekStart: videoJobs.weekStart })
        .from(videoJobs)
        .where(
          and(
            eq(videoJobs.userId, userId),
            or(
              notInArray(videoJobs.status, ["failed", "cancelled"]),
              eq(videoJobs.errorCode, "cancelled_charged"),
            ),
          ),
        );
      return {
        active: mine.some((job) => ACTIVE.includes(job.status)),
        thisWeek: mine.filter((job) => job.weekStart === weekStart).length,
      };
    },
    async cancels(userId, since, renderWeight) {
      const [row] = await tx
        .select({
          made: sql<string>`coalesce(sum(case when ${videoJobs.errorCode} = 'cancelled_render'
            then ${renderWeight}::int else 1 end), 0)`,
        })
        .from(videoJobs)
        .where(
          and(
            eq(videoJobs.userId, userId),
            eq(videoJobs.status, "cancelled"),
            gte(videoJobs.finishedAt, since),
          ),
        );
      return Number(row?.made ?? 0);
    },
    async email(userId) {
      const [row] = await tx.select({ email: users.email }).from(users).where(eq(users.id, userId));
      return row?.email;
    },
    async addFile(file) {
      const [row] = await tx
        .insert(files)
        .values(file)
        .onConflictDoUpdate({ target: files.storageKey, set: { sha256: file.sha256 } })
        .returning({ id: files.id });
      if (!row) throw new Error("Không ghi được file phim");
      return row.id;
    },
    async dropFile(id) {
      await tx.delete(files).where(eq(files.id, id));
    },
  },
  spending: {
    async reserve({ at, ...row }) {
      await tx.insert(aiRequests).values({
        ...row,
        idempotencyKey: randomUUID(),
        toolKey: "video",
        usesCredit: false,
        status: "reserved",
        createdAt: at,
      });
    },
    async settle(videoJobId, { status, actualVnd, at }) {
      await tx
        .update(aiRequests)
        .set({ status, actualVnd, settledAt: at })
        .where(and(eq(aiRequests.videoJobId, videoJobId), eq(aiRequests.status, "reserved")));
    },
  },
  jobs: {
    async make(name, jobId) {
      await enqueue(await queue(), name, { jobId }, tx);
    },
    async mail(email) {
      await enqueue(await queue(), "email.send", email, tx);
    },
  },
});

export const videoUnitOfWork = (db: Db, queue: () => Promise<Queue>): VideoUnitOfWork =>
  unitOfWork(db, (tx) => repos(tx, queue));

/** Phim của một tài khoản, mới nhất trước. */
export async function listVideoJobs(db: Db, userId: string) {
  const rows = await db
    .select()
    .from(videoJobs)
    .where(eq(videoJobs.userId, userId))
    .orderBy(desc(videoJobs.createdAt))
    .limit(30);
  return rows.map(toJob);
}

/** File của một phim đã xong, chỉ trả cho chủ phim. */
export async function findVideoFiles(db: Db, jobId: string, userId: string) {
  const [job] = await db
    .select()
    .from(videoJobs)
    .where(and(eq(videoJobs.id, jobId), eq(videoJobs.userId, userId)));
  const ids = [job?.outputFileId, job?.subtitleFileId].filter((id) => typeof id === "string");
  if (!job || ids.length < 2) return undefined;
  return { title: job.title, videoId: ids[0] as string, subtitleId: ids[1] as string };
}

export async function findStoredFile(db: Db, id: string) {
  const [row] = await db
    .select({ key: files.storageKey, mime: files.mime, kind: files.kind })
    .from(files)
    .where(and(eq(files.id, id), inArray(files.kind, ["video", "subtitle"])));
  return row;
}

/**
 * Phim treo quá 3 giờ thì hỏng, trả lượt và báo qua email; dòng tiền chuyển quá hạn. Giờ tính từ lúc
 * máy bắt đầu làm: phim còn xếp hàng chờ tới lượt thì không phải là treo.
 */
export async function failStuckVideos(db: Db, queue: () => Promise<Queue>, appOrigin: string) {
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('ai-budget'))`);
    const stuck = await tx.execute<{ video_job_id: string }>(sql`
      update ai_requests a
      set status = 'expired', actual_vnd = reserved_vnd, settled_at = now()
      where status = 'reserved' and video_job_id is not null
        and created_at < now() - interval '3 hours'
        and not exists (
          select 1 from pgboss.job j
          where j.name in ('video.storyboard', 'video.render')
            and j.data->>'jobId' = a.video_job_id::text
            and (j.state in ('created', 'retry')
              or (j.state = 'active' and j.started_on > now() - interval '3 hours')))
      returning video_job_id`);
    for (const { video_job_id: id } of stuck.rows) {
      const [film] = await tx
        .select({ title: videoJobs.title, status: videoJobs.status, email: users.email })
        .from(videoJobs)
        .innerJoin(users, eq(users.id, videoJobs.userId))
        .where(eq(videoJobs.id, id));
      if (!film || !["storyboarding", "rendering", "revising"].includes(film.status)) continue;
      const revising = film.status === "revising";
      await tx
        .update(videoJobs)
        .set(
          revising
            ? { status: "done", errorCode: "revise_failed", revisionCount: 0 }
            : { status: "failed", errorCode: "timeout", finishedAt: sql`now()` },
        )
        .where(eq(videoJobs.id, id));
      const mail = { to: film.email, ...filmFailedMail(film.title, revising, appOrigin) };
      await enqueue(await queue(), "email.send", mail, tx);
    }
  });
}
