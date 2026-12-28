/** Bình luận dưới bài blog (FR-BL-05). Chữ đã được kiểm ở `commentSchema`. */
import type { Actor } from "../../shared/actor.ts";
import type { Clock } from "../../shared/clock.ts";
import { err, ok, type Result } from "../../shared/result.ts";
import type { Comment, CommunityTx, CommunityUnitOfWork } from "../ports.ts";

export type CommentDeps = { uow: CommunityUnitOfWork; clock: Clock };
export type CommentError = { code: "UNAUTHENTICATED" | "FORBIDDEN" | "NOT_FOUND" };

export const addComment =
  (deps: CommentDeps) =>
  async (
    actor: Actor,
    postId: string,
    content: string,
  ): Promise<Result<{ id: string }, CommentError>> => {
    if (actor.kind === "guest") return err({ code: "UNAUTHENTICATED" });
    return deps.uow.run<{ id: string }, CommentError>(async (tx) => {
      const userId = await tx.userId(actor);
      if (!userId) return err({ code: "UNAUTHENTICATED" });
      if (!(await tx.comments.postPublished(postId))) return err({ code: "NOT_FOUND" });
      const id = await tx.comments.add({ postId, userId, content, at: deps.clock.now() });
      return ok({ id });
    });
  };

/** Người viết đổi bình luận của mình. Bình luận đã ẩn hoặc đã xóa thì coi như không có. */
const own =
  (deps: CommentDeps) =>
  async (
    actor: Actor,
    id: string,
    apply: (tx: CommunityTx, comment: Comment) => Promise<void>,
  ): Promise<Result<object, CommentError>> => {
    if (actor.kind === "guest") return err({ code: "UNAUTHENTICATED" });
    return deps.uow.run<object, CommentError>(async (tx) => {
      const userId = await tx.userId(actor);
      const comment = await tx.comments.lock(id);
      if (comment?.status !== "visible") return err({ code: "NOT_FOUND" });
      if (!userId || comment.userId !== userId) return err({ code: "FORBIDDEN" });
      await apply(tx, comment);
      return ok({});
    });
  };

export const editComment = (deps: CommentDeps) => (actor: Actor, id: string, content: string) =>
  own(deps)(actor, id, (tx) => tx.comments.save(id, { content, updatedAt: deps.clock.now() }));

// Giữ lại dòng để báo cáo đang chờ vẫn xem được người viết đã viết gì.
export const deleteComment = (deps: CommentDeps) => (actor: Actor, id: string) =>
  own(deps)(actor, id, (tx) =>
    tx.comments.save(id, { status: "deleted", updatedAt: deps.clock.now() }),
  );

export const hideComment =
  (deps: CommentDeps) =>
  async (actor: Actor, id: string): Promise<Result<object, CommentError>> => {
    if (actor.kind !== "member") return err({ code: "FORBIDDEN" });
    return deps.uow.run<object, CommentError>(async (tx) => {
      const comment = await tx.comments.lock(id);
      if (comment?.status !== "visible") return err({ code: "NOT_FOUND" });
      await tx.comments.save(id, { status: "hidden", updatedAt: deps.clock.now() });
      return ok({});
    });
  };
