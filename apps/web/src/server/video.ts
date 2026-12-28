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
  type VideoJob,
} from "@piochio/core";
import { queue, server } from "./context";

export const toView = (job: VideoJob): VideoJobView => ({
  id: job.id,
  title: job.title,
  length: job.options.dai,
  status: job.status,
  scenes: job.scenes,
  revised: job.revisionCount > 0,
  reviseFailed: job.errorCode === "revise_failed",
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
  return {
    enabled: env.VIDEO_MAKER,
    userId,
    request: requestVideo(deps),
    approve: approveStoryboard(deps),
    revise: reviseVideo(deps),
    cancel: cancelVideo(deps),
    list: async (id: string) => (await listVideoJobs(db, id)).map(toView),
    /** Một phim của chính người gọi; phim người khác coi như không có. */
    async find(actor: Actor, jobId: string) {
      const owner = await userId(actor);
      if (!owner) return undefined;
      const found = await uow.run<VideoJob | undefined, never>(async (tx) =>
        ok(await tx.videos.lock(jobId)),
      );
      return found.ok && found.value?.userId === owner ? toView(found.value) : undefined;
    },
  };
}
