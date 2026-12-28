/** Biểu mẫu trống của khu nhóm. */
import type { ItemFormValues, PostFormValues } from "@piochio/contracts";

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
  items: [],
  body: { type: "doc", content: [{ type: "paragraph" }] },
  ai: "",
  rights: false,
  reviewer: "",
};
