/** Ráp use case đăng mục với database, hàng đợi, đồng hồ và mã ngẫu nhiên. */
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { needsUnitOfWork, publishingUnitOfWork } from "@piochio/adapters";
import {
  hideItem,
  hidePost,
  publishItem,
  publishPost,
  rejectReview,
  saveItem,
  savePost,
  seeNeed,
  sendNeed,
  type Tokens,
} from "@piochio/core";
import { queue, server } from "./context";

const tokens: Tokens = {
  hash: (token) => createHash("sha256").update(token).digest("hex"),
  make() {
    const token = randomBytes(32).toString("base64url");
    return { token, hash: this.hash(token) };
  },
};

export function publishing() {
  const { db, clock, env } = server();
  const switches: Record<string, boolean> = {
    lesson: env.LESSON_PLANNER,
    exam: env.EXAM_BUILDER,
    "game-workshop": env.GAME_WORKSHOP,
    video: env.VIDEO_MAKER,
  };
  const deps = {
    uow: publishingUnitOfWork(db, queue),
    clock,
    tokens,
    ownHosts: [new URL(env.APP_ORIGIN).hostname, new URL(env.APPS_ORIGIN).hostname],
    toolEnabled: (key: string) => switches[key] ?? false,
  };
  return {
    save: saveItem(deps),
    publish: publishItem(deps),
    hide: hideItem(deps),
    reject: rejectReview(deps),
    savePost: savePost(deps),
    publishPost: publishPost(deps),
    hidePost: hidePost(deps),
  };
}

export function needs() {
  const { db, clock } = server();
  const deps = { uow: needsUnitOfWork(db), clock };
  return { send: sendNeed(deps), see: seeNeed(deps) };
}
