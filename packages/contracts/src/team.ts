/** Biểu mẫu ở khu của nhóm: hình dạng dữ liệu và quy tắc "còn thiếu gì thì chưa đăng được". */
import { z } from "zod";
import { AREAS, GRADES, POST_CATEGORIES, PURPOSES, SUBJECTS } from "./taxonomy.ts";

const codes = <T extends string>(labels: Record<T, string>) => Object.keys(labels) as [T, ...T[]];
const yesNo = z.enum(["", "0", "1"]);
/** Mã của lựa chọn "chính mình" trong ô người xem lại. */
export const SELF_REVIEWER = "toi";

const publishFields = { rights: z.boolean(), reviewer: z.string() };

export const itemFormSchema = z.object({
  type: z.enum(["app", "material", "livestream"]),
  /** 0: trò chơi, 1: thí nghiệm, 2: công cụ nhập yêu cầu. */
  group: z.enum(["0", "1", "2"]),
  experiments: z.string(),
  title: z.string().max(80),
  summary: z.string().max(160),
  description: z.string().max(2000),
  grades: z.array(z.enum(codes(GRADES))),
  subjects: z.array(z.enum(codes(SUBJECTS))),
  areas: z.array(z.enum(codes(AREAS))),
  purposes: z.array(z.enum(codes(PURPOSES))),
  link: z.string(),
  guide: z.string(),
  ai: yesNo,
  callsAi: yesNo,
  author: z.string(),
  source: z.string(),
  ...publishFields,
});
export type ItemFormValues = z.infer<typeof itemFormSchema>;

export const postFormSchema = z.object({
  title: z.string().max(100),
  summary: z.string().max(160),
  category: z.enum(codes(POST_CATEGORIES)),
  /** Slug của mục được gắn, rỗng là chưa gắn. */
  item: z.string(),
  /** Nội dung dạng JSON của trình soạn, không lưu HTML. */
  body: z.record(z.string(), z.unknown()),
  ai: yesNo,
  ...publishFields,
});
export type PostFormValues = z.infer<typeof postFormSchema>;

export const reportDecisionSchema = z.object({
  reason: z.string().trim().min(1, "Ghi lý do, để người trực sau hiểu."),
});

/** Bỏ dấu, chữ thường, gộp khoảng trắng: để so tên trùng và tạo slug. */
export const foldTitle = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

export const titleSlug = (title: string) =>
  foldTitle(title)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export type Gap = { field: string; label: string };
export type SaveIntent = "publish" | "draft";

function reviewGaps(values: { rights: boolean; reviewer: string }, needsReviewer: boolean) {
  const gaps: Gap[] = [];
  if (!values.rights) gaps.push({ field: "rights", label: "Xác nhận quyền dùng nội dung" });
  if (needsReviewer && !values.reviewer) {
    gaps.push({ field: "reviewer", label: "Người đã xem lại" });
  }
  if (values.reviewer === SELF_REVIEWER) {
    gaps.push({ field: "reviewer", label: "Người xem lại phải khác người đăng" });
  }
  return gaps;
}

/** Nháp lưu được dù thiếu, kể cả tên; chỉ chặn tên trùng. */
export function itemGaps(
  values: ItemFormValues,
  context: { intent: SaveIntent; needsReviewer: boolean; otherTitles: string[] },
): Gap[] {
  const gaps: Gap[] = [];
  const add = (missing: boolean, field: string, label: string) => {
    if (missing) gaps.push({ field, label });
  };
  const publish = context.intent === "publish";
  const title = foldTitle(values.title);
  add(publish && !title, "title", "Tên");
  add(
    Boolean(title) && context.otherTitles.some((other) => foldTitle(other) === title),
    "title",
    "Tên này đã có trên chợ",
  );
  if (!publish) return gaps;
  add(!values.summary.trim(), "summary", "Mô tả ngắn");
  if (values.type !== "livestream") {
    const { grades } = values;
    add(grades.length === 0, "grades", "Cấp học");
    add(grades.some((g) => g !== "mam-non") && !values.subjects.length, "subjects", "Môn");
    add(grades.includes("mam-non") && !values.areas.length, "areas", "Lĩnh vực phát triển");
    add(values.purposes.length === 0, "purposes", "Dùng để");
  }
  return [...gaps, ...reviewGaps(values, context.needsReviewer)];
}

export function postGaps(
  values: PostFormValues,
  context: { intent: SaveIntent; needsReviewer: boolean },
): Gap[] {
  if (context.intent === "draft") return [];
  const gaps: Gap[] = [];
  if (!values.title.trim()) gaps.push({ field: "title", label: "Tên" });
  if (!values.summary.trim()) gaps.push({ field: "summary", label: "Mô tả ngắn" });
  if (values.category === "huong-dan" && !values.item) {
    gaps.push({ field: "item", label: "Gắn ít nhất một mục của chợ" });
  }
  return [...gaps, ...reviewGaps(values, context.needsReviewer)];
}
