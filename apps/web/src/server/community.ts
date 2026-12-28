import "server-only";
import { communityUnitOfWork } from "@piochio/adapters";
import {
  type Actor,
  addComment,
  decideReport,
  deleteComment,
  editComment,
  hideComment,
  ok,
  rateItem,
  sendReport,
} from "@piochio/core";
import { queue, server } from "./context";

export function community() {
  const { db, env, clock } = server();
  const uow = communityUnitOfWork(db, queue);
  const comments = { uow, clock };
  const reports = { uow, clock, teamEmail: env.TEAM_EMAIL, appOrigin: env.APP_ORIGIN };
  return {
    /** Mã tài khoản của người gọi, khách thì không có. */
    async userId(actor: Actor) {
      if (actor.kind === "guest") return undefined;
      const found = await uow.run<string | undefined, never>(async (tx) =>
        ok(await tx.userId(actor)),
      );
      return found.ok ? found.value : undefined;
    },
    addComment: addComment(comments),
    editComment: editComment(comments),
    deleteComment: deleteComment(comments),
    hideComment: hideComment(comments),
    report: sendReport(reports),
    decide: decideReport(reports),
    rate: rateItem(comments),
  };
}
