/**
 * Dữ liệu giả lấy từ bản mẫu, dùng tới khi có database (G2).
 * Các phần khác của trang chỉ đọc qua các hàm ở đây.
 */
import type {
  Area,
  Grade,
  PostCategory,
  PublishStatus,
  Purpose,
  Subject,
} from "@piochio/contracts";
import experimentData from "./experiments.json";
import itemData from "./items.json";
import postData from "./posts.json";

export type Item = {
  slug: string;
  title: string;
  type: "app" | "material" | "livestream";
  appGroup: "game" | "lab" | "ai_tool" | null;
  toolKey: "lesson" | "exam" | "game-workshop" | "video" | null;
  art: string;
  images: string[];
  summary: string;
  description: string[];
  grades: Grade[];
  subjects: Subject[];
  areas: Area[];
  purposes: Purpose[];
  useCount: number;
  publishedAt: string;
  status: PublishStatus;
  hasAiContent: boolean;
  callsAi: boolean;
  betaSubject: string | null;
  player: "thuyen" | "hinh" | "quay" | "quiz" | "anh" | null;
  quiz: "ps" | "van" | "anh" | "su" | null;
  photo: string | null;
  file: { kind: string; size: string } | null;
  guide: string | null;
};

export type Post = {
  slug: string;
  title: string;
  category: PostCategory;
  art: string;
  publishedAt: string;
  summary: string;
  items: string[];
  hasVideo: boolean;
  hasAiContent: boolean;
  status: PublishStatus;
  body: string[];
};

export type Experiment = {
  id: number;
  subject: Subject;
  item: string;
  name: string;
  question: string;
  adjustable: string;
  art: string;
  photo: string | null;
};

export const allItems = itemData as Item[];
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
export const publishedExperiments = () =>
  (experimentData as Experiment[]).filter(
    (experiment) => findItem(experiment.item)?.status === "published",
  );
/** 2026-12-22 → 22/12/2026. */
export const formatDate = (iso: string) => iso.split("-").reverse().join("/");
