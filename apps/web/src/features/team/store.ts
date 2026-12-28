"use client";

/** Dữ liệu giả sống ở trình duyệt: lưu, đăng, ẩn chỉ đổi ở đây; tải lại trang là về ban đầu. */
import type { PublishStatus } from "@piochio/contracts";
import { useSyncExternalStore } from "react";
import { type Decision, type Need, needs, type Report, reports } from "@/mock/team";
import { seedItems, seedPosts, type TeamItem, type TeamPost } from "./records";

type State = { items: TeamItem[]; posts: TeamPost[]; needs: Need[]; reports: Report[] };

const initial: State = { items: seedItems(), posts: seedPosts(), needs, reports };
let state = initial;
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  for (const listener of listeners) listener();
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useTeam = () =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => initial,
  );
export const readTeam = () => state;

function upsert<T extends { slug: string }>(list: T[], record: T, previous: string) {
  return list.some((entry) => entry.slug === previous)
    ? list.map((entry) => (entry.slug === previous ? record : entry))
    : [...list, record];
}
export const saveItem = (record: TeamItem, previous = record.slug) =>
  set({ items: upsert(state.items, record, previous) });
export const savePost = (record: TeamPost, previous = record.slug) =>
  set({ posts: upsert(state.posts, record, previous) });

const withStatus = <T extends { slug: string; status: PublishStatus }>(
  list: T[],
  slug: string,
  status: PublishStatus,
) => list.map((entry) => (entry.slug === slug ? { ...entry, status } : entry));

export const hideItem = (slug: string) => set({ items: withStatus(state.items, slug, "hidden") });
export const hidePost = (slug: string) => set({ posts: withStatus(state.posts, slug, "hidden") });

export const markNeedSeen = (id: number) =>
  set({ needs: state.needs.map((need) => (need.id === id ? { ...need, seen: true } : need)) });

/** Chọn "Đã ẩn" thì ẩn luôn nội dung bị báo cáo. */
export function decideReport(id: number, decision: Decision, decisionReason: string) {
  const report = state.reports.find((entry) => entry.id === id);
  if (!report) return;
  set({
    reports: state.reports.map((entry) =>
      entry.id === id ? { ...entry, decision, decisionReason } : entry,
    ),
  });
  const [, area, slug] = report.href.split("/");
  // Báo cáo về bình luận trỏ tới bài viết: không ẩn cả bài.
  if (decision !== "Đã ẩn" || !slug || report.target.startsWith("Bình luận")) return;
  if (area === "cho") hideItem(slug);
  if (area === "blog") hidePost(slug);
}

/** Slug tạm của bản nháp mới; lần đăng đầu tiên mới đổi sang slug theo tên. */
export const draftSlug = () => `nhap-${Math.random().toString(36).slice(2, 8)}`;
export function freeSlug(base: string, list: { slug: string }[]) {
  let slug = base || draftSlug();
  for (let n = 2; list.some((entry) => entry.slug === slug); n += 1) slug = `${base}-${n}`;
  return slug;
}
