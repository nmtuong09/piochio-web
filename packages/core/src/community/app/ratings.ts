/** Chấm sao (FR-DG-01, BR-04): giáo viên đã dùng mục mới chấm được, mỗi người một đánh giá. */
import type { Actor } from "../../shared/actor.ts";
import type { Clock } from "../../shared/clock.ts";
import { err, ok, type Result } from "../../shared/result.ts";
import type { CommunityUnitOfWork } from "../ports.ts";

export type RatingError = {
  code: "UNAUTHENTICATED" | "FORBIDDEN" | "NOT_FOUND" | "NOT_USED";
};

export const rateItem =
  (deps: { uow: CommunityUnitOfWork; clock: Clock }) =>
  async (
    actor: Actor,
    itemId: string,
    rating: { stars: number; text: string },
  ): Promise<Result<object, RatingError>> => {
    if (actor.kind === "guest") return err({ code: "UNAUTHENTICATED" });
    // Thành viên nhóm không chấm sao cho mục của nhóm.
    if (actor.kind === "member") return err({ code: "FORBIDDEN" });
    return deps.uow.run<object, RatingError>(async (tx) => {
      const userId = await tx.userId(actor);
      if (!userId) return err({ code: "UNAUTHENTICATED" });
      if (!(await tx.ratings.published(itemId))) return err({ code: "NOT_FOUND" });
      if (!(await tx.ratings.used(itemId, userId))) return err({ code: "NOT_USED" });
      await tx.ratings.save({
        itemId,
        userId,
        stars: rating.stars,
        content: rating.text,
        at: deps.clock.now(),
      });
      return ok({});
    });
  };
