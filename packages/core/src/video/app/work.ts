/** Việc nền của phim. Chạy lại từ đầu không tạo hai phim: chỉ làm khi trạng thái còn đúng. */

import { AiProviderError } from "../../ai/index.ts";
import type { Clock } from "../../shared/clock.ts";
import { ok } from "../../shared/result.ts";
import { nextVideoState, type VideoEvent } from "../domain/state.ts";
import type { VideoJob, VideoMaker, VideoTx, VideoUnitOfWork } from "../ports.ts";
import { reserve, VIDEO_MAX_COST } from "./requests.ts";

export type WorkDeps = {
  uow: VideoUnitOfWork;
  clock: Clock;
  monthlyBudgetVnd: number;
  maker: VideoMaker;
  files: { put(key: string, bytes: Uint8Array): Promise<void>; delete(key: string): Promise<void> };
  hash(bytes: Uint8Array): string;
  appOrigin: string;
};

export const KEEP_DAYS = 30;

const read = async (uow: VideoUnitOfWork, id: string) => {
  const found = await uow.run<VideoJob | undefined, never>(async (tx) =>
    ok(await tx.videos.lock(id)),
  );
  return found.ok ? found.value : undefined;
};

/** Ghi kết quả, chỉ khi phim vẫn đang ở bước đó (chưa bị dừng, chưa quá hạn). */
async function finish(
  deps: WorkDeps,
  job: VideoJob,
  event: VideoEvent,
  apply: (tx: VideoTx) => Promise<Parameters<VideoTx["videos"]["save"]>[1]>,
) {
  const done = await deps.uow.run<boolean, never>(async (tx) => {
    await tx.ai.lock();
    const now = await tx.videos.lock(job.id);
    const status = now && now.status === job.status && nextVideoState(now.status, event);
    if (!status) return ok(false);
    await tx.videos.save(job.id, { status, ...(await apply(tx)) });
    return ok(true);
  });
  return done.ok && done.value;
}

/** FR-PH-02: phim lỗi thì báo qua email. Gửi trong cùng giao dịch với việc đổi trạng thái. */
export const filmFailedMail = (title: string, revising: boolean, appOrigin: string) =>
  revising
    ? {
        subject: `Phim "${title}" sửa chưa được`,
        text: `Phim cũ còn nguyên, thầy cô vào nhờ sửa lại được: ${appOrigin}/tai-khoan`,
      }
    : {
        subject: `Phim "${title}" làm chưa được`,
        text: `Thầy cô không mất lượt phim, gửi lại yêu cầu được: ${appOrigin}/cho/lam-phim-ngan/mo`,
      };

async function mailFailure(deps: WorkDeps, tx: VideoTx, job: VideoJob, revising = false) {
  const to = await tx.videos.email(job.userId);
  if (to) await tx.jobs.mail({ to, ...filmFailedMail(job.title, revising, deps.appOrigin) });
}

/** Hãng báo lỗi kèm tiền thì theo số đó; không biết thì ghi mức đã giữ, như gọi AI (kế hoạch 6.4). */
const costOf = (error: unknown, step: keyof typeof VIDEO_MAX_COST) =>
  error instanceof AiProviderError ? error.costVnd : VIDEO_MAX_COST[step];

async function giveUp(deps: WorkDeps, job: VideoJob, actualVnd: number) {
  const revising = job.status === "revising";
  await finish(deps, job, revising ? "revise_failed" : "fail", async (tx) => {
    await tx.spending.settle(job.id, { status: "failed", actualVnd, at: deps.clock.now() });
    await mailFailure(deps, tx, job, revising);
    // Sửa lỗi thì giữ phim cũ và trả lại lần sửa.
    return revising
      ? { errorCode: "revise_failed", revisionCount: 0 }
      : { errorCode: "maker", finishedAt: deps.clock.now() };
  });
}

export const writeStoryboard = (deps: WorkDeps) => async (jobId: string) => {
  const job = await read(deps.uow, jobId);
  if (job?.status !== "storyboarding") return;
  let written: Awaited<ReturnType<VideoMaker["writeStoryboard"]>>;
  try {
    written = await deps.maker.writeStoryboard(job);
  } catch (error) {
    return giveUp(deps, job, costOf(error, "storyboard"));
  }
  const skip = !job.options.duyet;
  await finish(deps, job, skip ? "storyboard_skipped" : "storyboard_ready", async (tx) => {
    await tx.spending.settle(jobId, {
      status: "succeeded",
      actualVnd: written.costVnd,
      at: deps.clock.now(),
    });
    if (!skip) return { scenes: written.scenes };
    // Bỏ qua duyệt thì giữ tiền dựng phim ngay; hết phần AI thì dừng, không mất lượt.
    const held = await reserve(tx, deps, job.userId, jobId, "render");
    if (!held.ok) {
      await mailFailure(deps, tx, job);
      return {
        scenes: written.scenes,
        status: "failed",
        errorCode: "budget",
        finishedAt: deps.clock.now(),
      };
    }
    await tx.jobs.make("video.render", jobId);
    return { scenes: written.scenes };
  });
};

export const renderVideo = (deps: WorkDeps) => async (jobId: string) => {
  const job = await read(deps.uow, jobId);
  if (job?.status !== "rendering" && job?.status !== "revising") return;
  // Tên file sinh từ mã phim và lần chạy, chạy lại thì ghi đè.
  const base = `phim/${job.id}-${job.revisionCount}`;
  const keys = { video: `${base}.mp4`, subtitle: `${base}.vtt` };
  let made: Awaited<ReturnType<VideoMaker["render"]>>;
  try {
    made = await deps.maker.render(job);
  } catch (error) {
    return giveUp(deps, job, costOf(error, "render"));
  }
  try {
    await deps.files.put(keys.video, made.video);
    await deps.files.put(keys.subtitle, made.subtitle);
  } catch {
    // Phim đã dựng xong nên hãng đã tính tiền.
    return giveUp(deps, job, made.costVnd);
  }
  const old: string[] = [];
  const kept = await finish(
    deps,
    job,
    job.status === "revising" ? "revised" : "rendered",
    async (tx) => {
      const now = deps.clock.now();
      const add = (kind: "video" | "subtitle", bytes: Uint8Array) =>
        tx.videos.addFile({
          storageKey: keys[kind],
          kind,
          originalName: keys[kind].slice("phim/".length),
          mime: kind === "video" ? "video/mp4" : "text/vtt",
          sizeBytes: bytes.length,
          sha256: deps.hash(bytes),
        });
      const outputFileId = await add("video", made.video);
      const subtitleFileId = await add("subtitle", made.subtitle);
      await tx.spending.settle(jobId, { status: "succeeded", actualVnd: made.costVnd, at: now });
      // File bản cũ không còn ai trỏ tới, việc dọn hằng ngày xóa.
      old.push(...[job.outputFileId, job.subtitleFileId].filter((id) => id !== null));
      const email = await tx.videos.email(job.userId);
      if (email) {
        await tx.jobs.mail({
          to: email,
          subject: `Phim "${job.title}" đã xong`,
          text: `Thầy cô vào trang Tài khoản để xem và tải phim: ${deps.appOrigin}/tai-khoan\nPhim giữ ${KEEP_DAYS} ngày rồi xóa.`,
        });
      }
      return {
        outputFileId,
        subtitleFileId,
        errorCode: null,
        finishedAt: now,
        expiresAt: new Date(now.getTime() + KEEP_DAYS * 86_400_000),
      };
    },
  );
  if (!kept) {
    await deps.files.delete(keys.video);
    await deps.files.delete(keys.subtitle);
  }
};
