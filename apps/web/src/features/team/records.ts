/** Biểu mẫu trống, và bài giả như khu nhóm nhìn thấy: giá trị biểu mẫu kèm trạng thái, người đăng, ngày sửa. */
import type { ItemFormValues, PostFormValues, PublishStatus } from "@piochio/contracts";
import { allPosts, formatDate, type Post } from "@/mock";
import { ME, POST_AUTHORS } from "@/mock/team";
import { bodyDocument } from "./post-content";

type Meta = { slug: string; status: PublishStatus; by: string; date: string };
export type TeamPost = Meta & { values: PostFormValues };

export const EMPTY_ITEM: ItemFormValues = {
  type: "app",
  group: "0",
  experiments: "",
  title: "",
  summary: "",
  description: "",
  grades: [],
  subjects: [],
  areas: [],
  purposes: [],
  link: "",
  guide: "",
  ai: "",
  callsAi: "",
  author: "Nhóm Piochio",
  source: "",
  rights: false,
  reviewer: "",
};

export const EMPTY_POST: PostFormValues = {
  title: "",
  summary: "",
  category: "huong-dan",
  item: "",
  body: bodyDocument([]),
  ai: "",
  rights: false,
  reviewer: "",
};

function postRecord(post: Post): TeamPost {
  return {
    slug: post.slug,
    status: post.status,
    by: POST_AUTHORS[post.slug] ?? ME,
    date: formatDate(post.publishedAt),
    values: {
      title: post.title,
      summary: post.summary,
      category: post.category,
      item: post.items[0] ?? "",
      body: bodyDocument(post.body),
      ai: post.hasAiContent ? "1" : "0",
      rights: post.status === "published",
      reviewer: "",
    },
  };
}

export const seedPosts = () => allPosts.map(postRecord);
