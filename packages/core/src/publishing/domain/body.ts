/** Lọc nội dung bài theo danh sách thẻ được phép (kế hoạch 7.3). Thẻ lạ bị bỏ, kể cả bên trong. */
import {
  isPostHref,
  type PostDoc,
  type PostMark,
  type PostNode,
  VIDEO_ID,
} from "@piochio/contracts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MAX_DEPTH = 6;

type Raw = Record<string, unknown>;
const record = (value: unknown): Raw =>
  typeof value === "object" && value !== null ? (value as Raw) : {};
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

function cleanMarks(raw: unknown): PostMark[] {
  return list(raw).flatMap((mark): PostMark[] => {
    const { type, attrs } = record(mark);
    if (type === "bold") return [{ type }];
    if (type === "italic") return [{ type }];
    const { href } = record(attrs);
    return type === "link" && typeof href === "string" && isPostHref(href)
      ? [{ type, attrs: { href } }]
      : [];
  });
}

function cleanNode(raw: unknown, depth: number, fileIds: Set<string>): PostNode[] {
  if (depth > MAX_DEPTH) return [];
  const { type, content, attrs, text, marks } = record(raw);
  const inner = () => list(content).flatMap((child) => cleanNode(child, depth + 1, fileIds));
  const { fileId, videoId } = record(attrs);
  switch (type) {
    case "text": {
      if (typeof text !== "string" || !text) return [];
      const kept = cleanMarks(marks);
      return [kept.length ? { type, text, marks: kept } : { type, text }];
    }
    case "hardBreak":
      return [{ type }];
    case "image":
      if (typeof fileId !== "string" || !UUID.test(fileId)) return [];
      fileIds.add(fileId);
      return [{ type, attrs: { fileId } }];
    case "youtube":
      return typeof videoId === "string" && VIDEO_ID.test(videoId)
        ? [{ type, attrs: { videoId } }]
        : [];
    case "heading":
      return [{ type, attrs: { level: 2 }, content: inner() }];
    case "paragraph":
    case "bulletList":
    case "orderedList":
    case "listItem":
    case "blockquote":
      return [{ type, content: inner() }];
    default:
      return [];
  }
}

/** Bài chưa đăng hoặc đã ẩn chỉ thành viên nhóm xem được; không có trang "đã ẩn" như mục. */
export const canSeePost = (status: "draft" | "published" | "hidden", actor: { kind: string }) =>
  status === "published" || actor.kind === "member";

export function cleanBody(raw: unknown): { body: PostDoc; fileIds: string[] } {
  const fileIds = new Set<string>();
  const content = list(record(raw).content).flatMap((node) => cleanNode(node, 1, fileIds));
  return { body: { type: "doc", content }, fileIds: [...fileIds] };
}
