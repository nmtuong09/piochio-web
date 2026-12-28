/** Ráp use case đăng mục với database, hàng đợi, đồng hồ và mã ngẫu nhiên. */
import "server-only";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { findReviewKind, needsUnitOfWork, publishingUnitOfWork } from "@piochio/adapters";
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

/** Link xem lại này là của "mục" hay "bài". */
export const reviewKind = (token: string) => findReviewKind(server().db, tokens.hash(token));

/**
 * Thành viên nhóm không có cookie mã trình duyệt. Mã suy từ email bằng khóa bí mật, để đếm được
 * 3 lần một ngày mà bảng `needs` không lộ ai gửi.
 */
export function memberBrowserId(email: string) {
  const hex = createHmac("sha256", server().env.AUTH_SECRET).update(`need:${email}`).digest("hex");
  return hex.slice(0, 32).replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
}

export function needs() {
  const { db, clock } = server();
  const deps = { uow: needsUnitOfWork(db), clock };
  return { send: sendNeed(deps), see: seeNeed(deps) };
}
