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
  /** Mã các mục được gắn, theo thứ tự chọn. */
  items: z.array(z.uuid()).max(10),
  /** Nội dung dạng JSON của trình soạn, không lưu HTML. */
  body: z.record(z.string(), z.unknown()),
  ai: yesNo,
  ...publishFields,
});
export type PostFormValues = z.infer<typeof postFormSchema>;

/** Gửi lên API khi lưu một mục. */
export const itemSaveSchema = z.object({
  values: itemFormSchema,
  imageIds: z.array(z.uuid()).max(5),
  fileId: z.uuid().nullable(),
  /** Bản đang sửa; khác bản trong máy chủ là có người vừa sửa. */
  version: z.number().int().positive().optional(),
});
export type ItemSave = z.infer<typeof itemSaveSchema>;

export const publishSchema = z.object({
  version: z.number().int().positive(),
  /** Tên người đã xem lại. */
  reviewer: z.string(),
  rights: z.boolean(),
});
export type PublishRequest = z.infer<typeof publishSchema>;

/** Gửi lên API khi lưu một bài. */
export const postSaveSchema = z.object({
  values: postFormSchema,
  coverId: z.uuid().nullable(),
  version: z.number().int().positive().optional(),
});
export type PostSave = z.infer<typeof postSaveSchema>;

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

export type ExperimentLine = {
  name: string;
  subject: keyof typeof SUBJECTS;
  question: string;
};

/** Mỗi dòng "tên | môn | câu hỏi mở đầu". Dòng thiếu hoặc môn lạ thì báo số dòng. */
export function parseExperiments(text: string) {
  const lines: ExperimentLine[] = [];
  const wrong: number[] = [];
  const subjects = new Map(
    Object.entries(SUBJECTS).map(([code, label]) => [foldTitle(label), code]),
  );
  for (const [index, raw] of text.split("\n").entries()) {
    if (!raw.trim()) continue;
    const [name = "", subject = "", question = ""] = raw.split("|").map((part) => part.trim());
    const code = subjects.get(foldTitle(subject)) as ExperimentLine["subject"] | undefined;
    if (!titleSlug(name) || !code || !question) wrong.push(index + 1);
    else lines.push({ name, subject: code, question });
  }
  return { lines, wrong };
}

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
  const lab = values.type === "app" && values.group === "1";
  const experiments = lab ? parseExperiments(values.experiments) : { lines: [], wrong: [] };
  // Dòng sai không lưu được, nên chặn cả khi lưu nháp để khỏi mất chữ đã gõ.
  for (const line of experiments.wrong) {
    gaps.push({
      field: "experiments",
      label: `Thí nghiệm dòng ${line}: ghi đủ tên | môn | câu hỏi`,
    });
  }
  if (!publish) return gaps;
  add(lab && experiments.lines.length === 0, "experiments", "Ít nhất một thí nghiệm");
  add(!values.summary.trim(), "summary", "Mô tả ngắn");
  if (values.type !== "livestream") {
    const { grades } = values;
    add(grades.length === 0, "grades", "Cấp học");
    add(grades.some((g) => g !== "mam-non") && !values.subjects.length, "subjects", "Môn");
    add(grades.includes("mam-non") && !values.areas.length, "areas", "Lĩnh vực phát triển");
    add(values.purposes.length === 0, "purposes", "Dùng để");
  }
  add(!values.ai, "ai", "Có nội dung do AI tạo không");
  const asksAi = values.type === "livestream" || (values.type === "app" && values.group === "0");
  add(asksAi && !values.callsAi, "callsAi", "Có gọi AI khi dùng không");
  add(!values.author.trim(), "author", "Tác giả hiển thị");
  return [...gaps, ...reviewGaps(values, context.needsReviewer)];
}

/** Có chữ, ảnh hoặc video. */
function hasContent(node: unknown): boolean {
  const { type, text, content } = (node ?? {}) as Record<string, unknown>;
  if (type === "image" || type === "youtube") return true;
  if (typeof text === "string" && text.trim()) return true;
  return Array.isArray(content) && content.some(hasContent);
}

export function postGaps(
  values: PostFormValues,
  context: { intent: SaveIntent; needsReviewer: boolean },
): Gap[] {
  if (context.intent === "draft") return [];
  const gaps: Gap[] = [];
  if (!values.title.trim()) gaps.push({ field: "title", label: "Tên" });
  if (!values.summary.trim()) gaps.push({ field: "summary", label: "Mô tả ngắn" });
  if (!hasContent(values.body)) gaps.push({ field: "body", label: "Nội dung" });
  if (values.category === "huong-dan" && values.items.length === 0) {
    gaps.push({ field: "item", label: "Gắn ít nhất một mục của chợ" });
  }
  if (!values.ai) gaps.push({ field: "ai", label: "Có nội dung do AI viết không" });
  return [...gaps, ...reviewGaps(values, context.needsReviewer)];
}

export const newMemberSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Email chưa đúng.")),
  name: z.string().trim().min(1, "Ghi tên hiển thị.").max(60, "Tối đa 60 ký tự."),
});
export const removeMemberSchema = z.object({ email: z.email() });
export const dutySchema = z.object({
  /** Ngày thứ Hai của tuần. */
  week: z.iso.date().refine((day) => new Date(`${day}T00:00:00Z`).getUTCDay() === 1),
  /** Rỗng là bỏ phân công. */
  email: z.union([z.literal(""), z.email()]),
});
