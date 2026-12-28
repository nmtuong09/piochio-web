/**
 * Dữ liệu giả lấy từ bản mẫu. Chợ đã đọc database (G2); blog, khu nhóm và tài khoản còn dùng ở đây.
 * Hình vẽ của mục mẫu cũng lấy từ đây vì database chỉ giữ ảnh tải lên.
 */
import type { Experiment, Item, Post } from "@/data/types";
import experimentData from "./experiments.json";
import itemData from "./items.json";
import postData from "./posts.json";

export type { Experiment, Item, Post };

export const allItems = (
  itemData as Omit<Item, "id" | "launch" | "guideUrl" | "author" | "source">[]
).map(
  (item): Item => ({
    ...item,
    id: item.slug,
    launch: { kind: "builtin" },
    guideUrl: null,
    author: "Nhóm Piochio",
    source: null,
  }),
);
export const allPosts = postData as Post[];

export const findItem = (slug: string) => allItems.find((item) => item.slug === slug);
export const findPost = (slug: string) => allPosts.find((post) => post.slug === slug);
export const publishedItems = () => allItems.filter((item) => item.status === "published");
/** Mục trong chợ: game livestream để riêng. */
export const marketItems = () => publishedItems().filter((item) => item.type !== "livestream");
export const publishedPosts = () =>
  allPosts
    .filter((post) => post.status === "published")
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
type MockExperiment = Pick<
  Experiment,
  "subject" | "item" | "name" | "question" | "adjustable" | "art" | "photo"
> & { id: number };

export const allExperiments = (experimentData as MockExperiment[]).map((experiment): Experiment => {
  const item = findItem(experiment.item);
  return {
    ...experiment,
    id: String(experiment.id),
    slug: String(experiment.id),
    itemId: experiment.item,
    grades: item?.grades ?? [],
    isTrial: item?.betaSubject != null,
  };
});
export const publishedExperiments = () =>
  allExperiments.filter((experiment) => findItem(experiment.item)?.status === "published");
/** 2026-12-22 → 22/12/2026. */
export const formatDate = (iso: string) => iso.split("-").reverse().join("/");
