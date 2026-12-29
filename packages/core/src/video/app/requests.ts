/** Việc giáo viên làm với phim: gửi, duyệt phân cảnh, nhờ sửa, dừng (FR-PH-01, 02). */
import type { Scene, VideoValues } from "@piochio/contracts";
import { aiCalendar, dailyBudget, FREE_CANCELS_PER_DAY } from "../../ai/index.ts";
import type { Actor } from "../../shared/actor.ts";
import type { Clock } from "../../shared/clock.ts";
import { err, ok, type Result } from "../../shared/result.ts";
import { nextVideoState, type VideoEvent } from "../domain/state.ts";
import type { VideoTx, VideoUnitOfWork } from "../ports.ts";

export type VideoDeps = {
  uow: VideoUnitOfWork;
  clock: Clock;
  weeklyLimit: number;
  monthlyBudgetVnd: number;
  termsVersion: string;
};

/** Mức tiền giữ trước mỗi bước, đơn vị đồng. */
export const VIDEO_MAX_COST = { storyboard: 2000, render: 10_000 };

export type VideoError =
  | {
      code:
        | "UNAUTHENTICATED"
        | "NOT_CONFIRMED"
        | "TERMS_OUTDATED"
        | "NOT_FOUND"
        | "CONFLICT"
        | "FILM_IN_PROGRESS";
    }
  | { code: "NO_CREDIT" | "BUDGET_REACHED"; resetAt: Date };

async function allowedUser(tx: VideoTx, deps: VideoDeps, actor: Actor) {
  if (actor.kind === "guest") return err({ code: "UNAUTHENTICATED" as const });
  const user = await tx.ai.user(actor);
  if (!user) return err({ code: "UNAUTHENTICATED" as const });
  if (actor.kind !== "member" && !user.teacherConfirmed) {
    return err({ code: "NOT_CONFIRMED" as const });
  }
  if (user.termsVersion !== deps.termsVersion) return err({ code: "TERMS_OUTDATED" as const });
  return ok(user);
}

/** Giữ tiền cho một bước, nếu còn dưới trần ngày và tháng. */
export async function reserve(
  tx: VideoTx,
  deps: Pick<VideoDeps, "clock" | "monthlyBudgetVnd">,
  userId: string,
  videoJobId: string,
  step: keyof typeof VIDEO_MAX_COST,
): Promise<Result<null, VideoError>> {
  const cost = VIDEO_MAX_COST[step];
  const calendar = aiCalendar(deps.clock.now());
  const month = await tx.ai.spent(calendar.monthStart, calendar.nextMonth);
  if (month + cost > deps.monthlyBudgetVnd) {
    return err({ code: "BUDGET_REACHED", resetAt: calendar.monthResetAt });
  }
  const today = await tx.ai.spent(calendar.day, calendar.nextDay);
  if (today + cost > dailyBudget(deps.monthlyBudgetVnd, calendar.daysInMonth)) {
    return err({ code: "BUDGET_REACHED", resetAt: calendar.dayResetAt });
  }
  await tx.spending.reserve({
    userId,
    videoJobId,
    weekStart: calendar.weekStart,
    day: calendar.day,
    reservedVnd: cost,
    at: deps.clock.now(),
  });
  return ok(null);
}

export const requestVideo =
  (deps: VideoDeps) =>
  (actor: Actor, values: VideoValues): Promise<Result<{ id: string }, VideoError>> =>
    deps.uow.run(async (tx) => {
      await tx.ai.lock();
      const user = await allowedUser(tx, deps, actor);
      if (!user.ok) return user;
      const calendar = aiCalendar(deps.clock.now());
      const counts = await tx.videos.counts(user.value.id, calendar.weekStart);
      // BR-15: mỗi lúc một phim.
      if (counts.active) return err({ code: "FILM_IN_PROGRESS" });
      if (counts.thisWeek >= deps.weeklyLimit) {
        return err({ code: "NO_CREDIT", resetAt: calendar.weekResetAt });
      }
      const id = await tx.videos.add({
        userId: user.value.id,
        title: values.ten,
        brief: values.nd,
        options: values,
        weekStart: calendar.weekStart,
        at: deps.clock.now(),
      });
      const held = await reserve(tx, deps, user.value.id, id, "storyboard");
      if (!held.ok) return held;
      await tx.jobs.make("video.storyboard", id);
      return ok({ id });
    });

/** Đổi trạng thái một phim của chính người gọi. Phim của người khác coi như không có. */
const change =
  (deps: VideoDeps) =>
  (
    actor: Actor,
    id: string,
    event: VideoEvent,
    apply: (
      tx: VideoTx,
      job: NonNullable<Awaited<ReturnType<VideoTx["videos"]["lock"]>>>,
    ) => Promise<Result<Parameters<VideoTx["videos"]["save"]>[1], VideoError>>,
  ): Promise<Result<null, VideoError>> =>
    deps.uow.run(async (tx) => {
      await tx.ai.lock();
      const user = await allowedUser(tx, deps, actor);
      if (!user.ok) return user;
      const job = await tx.videos.lock(id);
      if (!job || job.userId !== user.value.id) return err({ code: "NOT_FOUND" });
      const status = nextVideoState(job.status, event);
      if (!status) return err({ code: "CONFLICT" });
      const patch = await apply(tx, job);
      if (!patch.ok) return patch;
      await tx.videos.save(id, { ...patch.value, status });
      return ok(null);
    });

export const approveStoryboard = (deps: VideoDeps) => (actor: Actor, id: string, scenes: Scene[]) =>
  change(deps)(actor, id, "approve", async (tx, job) => {
    const held = await reserve(tx, deps, job.userId, id, "render");
    if (!held.ok) return held;
    await tx.jobs.make("video.render", id);
    return ok({ scenes });
  });

// Mỗi phim nhờ sửa được một lần.
export const reviseVideo = (deps: VideoDeps) => (actor: Actor, id: string, note: string) =>
  change(deps)(actor, id, "revise", async (tx, job) => {
    if (job.revisionCount >= 1) return err({ code: "CONFLICT" });
    const held = await reserve(tx, deps, job.userId, id, "render");
    if (!held.ok) return held;
    await tx.jobs.make("video.render", id);
    return ok({ revisionNote: note, revisionCount: 1, errorCode: null });
  });

/** Hôm nay đã dừng quá số lần cho phép thì lần dừng kế tiếp mất lượt phim của tuần. */
export const stopCostsFilm = async (tx: VideoTx, userId: string, now: Date) =>
  (await tx.videos.cancels(userId, aiCalendar(now).dayStartAt, FREE_CANCELS_PER_DAY)) >=
  FREE_CANCELS_PER_DAY;

export const cancelVideo = (deps: VideoDeps) => (actor: Actor, id: string) =>
  change(deps)(actor, id, "cancel", async (tx, job) => {
    // Máy đang làm thì không biết hãng tính bao nhiêu: ghi theo mức đã giữ.
    const actualVnd =
      job.status === "storyboarding"
        ? VIDEO_MAX_COST.storyboard
        : job.status === "rendering"
          ? VIDEO_MAX_COST.render
          : 0;
    await tx.spending.settle(id, { status: "failed", actualVnd, at: deps.clock.now() });
    const costs = await stopCostsFilm(tx, job.userId, deps.clock.now());
    return ok({
      finishedAt: deps.clock.now(),
      errorCode: costs
        ? "cancelled_charged"
        : job.status === "rendering"
          ? "cancelled_render"
          : "cancelled",
    });
  });
