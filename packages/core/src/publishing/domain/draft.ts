/** Từ biểu mẫu ra dữ liệu của mục, và các quy tắc thuần khi lưu, đăng. */
import { type Gap, type ItemFormValues, titleSlug } from "@piochio/contracts";

export type LaunchKind = "link" | "file" | "builtin";

/** Phần của mục đang lưu mà quy tắc cần biết. */
export type StoredItem = {
  id: string;
  slug: string;
  status: "draft" | "published" | "hidden";
  version: number;
  publishedAt: Date | null;
  launchKind: LaunchKind | null;
  launchUrl: string | null;
  fileId: string | null;
  guideUrl: string | null;
  hasAiContent: boolean;
  callsAi: boolean;
  aiGatewayConfirmed: boolean;
  toolKey: string | null;
  imageCount: number;
};

const APP_GROUPS = { "0": "game", "1": "lab", "2": "ai_tool" } as const;

/** Link chỉ nhận https và không trỏ về tên máy của Piochio (kế hoạch 7.1). */
export function isOutsideLink(value: string, ownHosts: string[]): boolean {
  const url = URL.parse(value);
  return url?.protocol === "https:" && !ownHosts.includes(url.hostname);
}

export function toDraft(values: ItemFormValues, fileId: string | null, current: StoredItem | null) {
  const app = values.type === "app";
  const appGroup = app ? APP_GROUPS[values.group] : null;
  // Học liệu và thí nghiệm luôn không gọi AI, công cụ AI luôn có.
  const callsAi =
    appGroup === "ai_tool"
      ? true
      : values.type === "material" || appGroup === "lab"
        ? false
        : values.callsAi === "1";
  const link = values.type === "material" ? "" : values.link.trim();
  const file = values.type === "livestream" || link ? null : fileId;
  // Game có sẵn trong code giữ nguyên cách mở khi không ghi link hay file mới.
  const builtin = !link && !file && current?.launchKind === "builtin" && app;
  return {
    type: values.type,
    appGroup,
    title: values.title.trim(),
    summary: values.summary.trim(),
    description: values.description.trim(),
    grades: values.type === "livestream" ? [] : values.grades,
    subjects: values.grades.some((grade) => grade !== "mam-non") ? values.subjects : [],
    areas: values.grades.includes("mam-non") ? values.areas : [],
    purposes: values.type === "livestream" ? [] : values.purposes,
    launchKind: (link ? "link" : file ? "file" : builtin ? "builtin" : null) as LaunchKind | null,
    launchUrl: link || null,
    fileId: file,
    guideUrl: values.guide.trim() || null,
    hasAiContent: values.ai === "1",
    callsAi,
    // Khóa công cụ và xác nhận đã nối máy chủ do phần AI gắn (G8), biểu mẫu không đặt được.
    toolKey: callsAi ? (current?.toolKey ?? null) : null,
    authorName: values.author.trim() || "Nhóm Piochio",
    sourceLicense: values.source.trim() || null,
  };
}

export type Draft = ReturnType<typeof toDraft>;

export function linkGaps(values: ItemFormValues, fileId: string | null, ownHosts: string[]): Gap[] {
  const gaps: Gap[] = [];
  const link = values.type === "material" ? "" : values.link.trim();
  if (link && !isOutsideLink(link, ownHosts)) {
    gaps.push({
      field: "link",
      label: "Link ứng dụng phải bắt đầu bằng https://, ngoài trang này",
    });
  }
  if (link && fileId && values.type === "app") {
    gaps.push({ field: "link", label: "Chọn một trong hai: link hoặc file" });
  }
  const guide = values.guide.trim();
  if (guide && URL.parse(guide)?.protocol !== "https:") {
    gaps.push({ field: "guide", label: "Link hướng dẫn phải bắt đầu bằng https://" });
  }
  return gaps;
}

/** Thứ phải có khi đăng mà biểu mẫu chữ không thấy được: ảnh, file, máy chủ AI. */
export function assetGaps(
  draft: Pick<Draft, "launchKind" | "callsAi" | "toolKey">,
  context: { imageCount: number; needsImage: boolean; gatewayConfirmed: boolean },
): Gap[] {
  const gaps: Gap[] = [];
  if (context.needsImage && context.imageCount === 0) {
    gaps.push({ field: "image", label: "Ít nhất một ảnh minh họa" });
  }
  if (!draft.launchKind) gaps.push({ field: "launch", label: "File hoặc link ứng dụng" });
  if (draft.callsAi && !(context.gatewayConfirmed && draft.toolKey)) {
    gaps.push({ field: "callsAi", label: "Mục gọi AI chưa nối máy chủ Piochio, chưa đăng được" });
  }
  return gaps;
}

/** BR-03: đổi file, link hoặc một trong hai ô về AI của mục đã đăng thì phải chọn lại người xem. */
export function needsNewReview(current: StoredItem, draft: Draft): boolean {
  return (
    current.fileId !== draft.fileId ||
    current.launchUrl !== draft.launchUrl ||
    current.launchKind !== draft.launchKind ||
    current.hasAiContent !== draft.hasAiContent ||
    current.callsAi !== draft.callsAi
  );
}

/** Đường dẫn tạm của bản nháp. Đã đăng một lần thì không đổi nữa, để link đã chia sẻ còn dùng được. */
export const DRAFT_SLUG = "nhap-";
export const hasDraftSlug = (one: { slug: string; publishedAt: Date | null }) =>
  one.publishedAt === null && one.slug.startsWith(DRAFT_SLUG);

export function freeSlug(title: string, taken: (slug: string) => boolean): string {
  const base = titleSlug(title).slice(0, 60).replace(/-+$/, "") || "muc";
  let slug = base;
  for (let n = 2; taken(slug); n += 1) slug = `${base}-${n}`;
  return slug;
}
