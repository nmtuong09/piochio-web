/** Mục và bài như khu nhóm nhìn thấy: giá trị biểu mẫu kèm trạng thái, người đăng, ngày sửa. */
import {
  type ItemFormValues,
  type PostFormValues,
  type PublishStatus,
  SUBJECTS,
} from "@piochio/contracts";
import { allItems, allPosts, formatDate, type Item, type Post, publishedExperiments } from "@/mock";
import { ME, POST_AUTHORS } from "@/mock/team";
import { bodyDocument } from "./post-content";

type Meta = { slug: string; status: PublishStatus; by: string; date: string };
export type TeamItem = Meta & { art: string; values: ItemFormValues };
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

const experimentLines = (slug: string) =>
  publishedExperiments()
    .filter((experiment) => experiment.item === slug)
    .map((e) => `${e.name} | ${SUBJECTS[e.subject]} | ${e.question}`)
    .join("\n");

function itemRecord(item: Item): TeamItem {
  return {
    slug: item.slug,
    status: item.status,
    by: ME,
    date: formatDate(item.publishedAt),
    art: item.art,
    values: {
      ...EMPTY_ITEM,
      type: item.type,
      group: item.appGroup === "lab" ? "1" : item.appGroup === "ai_tool" ? "2" : "0",
      experiments: experimentLines(item.slug),
      title: item.title,
      summary: item.summary,
      description: item.description.join("\n"),
      grades: item.grades,
      subjects: item.subjects,
      areas: item.areas,
      purposes: item.purposes,
      ai: item.hasAiContent ? "1" : "0",
      callsAi: item.callsAi ? "1" : "0",
      rights: item.status === "published",
    },
  };
}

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

export const seedItems = () => allItems.map(itemRecord);
export const seedPosts = () => allPosts.map(postRecord);
/** Mục đã đăng nhưng chưa có bài hay video hướng dẫn (học liệu không cần). */
export const itemsWithGuide = new Set(allItems.filter((i) => i.guide).map((i) => i.slug));
