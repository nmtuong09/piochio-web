import "server-only";
import { listVideoJobs, videoUnitOfWork } from "@piochio/adapters";
import { TERMS_VERSION, type VideoJobView } from "@piochio/contracts";
import {
  type Actor,
  approveStoryboard,
  cancelVideo,
  ok,
  requestVideo,
  reviseVideo,
  stopCostsFilm,
  type VideoJob,
} from "@piochio/core";
import { queue, server } from "./context";

const toView = (job: VideoJob, stopCosts = false): VideoJobView => ({
  id: job.id,
  title: job.title,
  length: job.options.dai,
  status: job.status,
  scenes: job.scenes,
  revised: job.revisionCount > 0,
  reviseFailed: job.errorCode === "revise_failed",
  stopCosts,
  createdAt: job.createdAt.toISOString(),
  expiresAt: job.expiresAt?.toISOString() ?? null,
});

export function video() {
  const { db, env, clock } = server();
  const uow = videoUnitOfWork(db, queue);
  const deps = {
    uow,
    clock,
    weeklyLimit: env.VIDEO_WEEKLY_LIMIT,
    monthlyBudgetVnd: env.AI_MONTHLY_BUDGET_VND,
    termsVersion: TERMS_VERSION,
  };
  /** Mã tài khoản của người gọi, khách thì không có. */
  const userId = async (actor: Actor) => {
    if (actor.kind === "guest") return undefined;
    const found = await uow.run<string | undefined, never>(async (tx) =>
      ok((await tx.ai.user(actor))?.id),
    );
    return found.ok ? found.value : undefined;
  };
  /** Một phim kèm lời báo dừng có mất lượt không. */
  const withStop = async (job: VideoJob) => {
    const costs = await uow.run<boolean, never>(async (tx) =>
      ok(await stopCostsFilm(tx, job.userId, clock.now())),
    );
    return toView(job, costs.ok && costs.value);
  };
  return {
    enabled: env.VIDEO_MAKER,
    userId,
    request: requestVideo(deps),
    approve: approveStoryboard(deps),
    revise: reviseVideo(deps),
    cancel: cancelVideo(deps),
    list: async (id: string) => (await listVideoJobs(db, id)).map((job) => toView(job)),
    /** Phim mới nhất của một tài khoản. */
    async latest(id: string) {
      const [job] = await listVideoJobs(db, id);
      return job && withStop(job);
    },
    /** Một phim của chính người gọi; phim người khác coi như không có. */
    async find(actor: Actor, jobId: string) {
      const owner = await userId(actor);
      if (!owner) return undefined;
      const found = await uow.run<VideoJob | undefined, never>(async (tx) =>
        ok(await tx.videos.lock(jobId)),
      );
      return found.ok && found.value?.userId === owner ? withStop(found.value) : undefined;
    },
  };
}
