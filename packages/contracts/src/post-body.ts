/** Nội dung bài blog: JSON của trình soạn. Chỉ các thẻ dưới đây được lưu và hiện ra. */

export type PostMark =
  { type: "bold" } | { type: "italic" } | { type: "link"; attrs: { href: string } };

export type PostNode =
  | { type: "paragraph"; content?: PostNode[] }
  | { type: "heading"; attrs: { level: 2 }; content?: PostNode[] }
  | { type: "bulletList" | "orderedList" | "listItem" | "blockquote"; content?: PostNode[] }
  | { type: "text"; text: string; marks?: PostMark[] }
  | { type: "hardBreak" }
  | { type: "image"; attrs: { fileId: string } }
  | { type: "youtube"; attrs: { videoId: string } };

export type PostDoc = { type: "doc"; content: PostNode[] };

/** Link trong bài chỉ nhận `https` và đường dẫn trong trang. */
export function isPostHref(href: string): boolean {
  if (href.startsWith("/")) return !/^\/[/\\]/.test(href) && !/[\s\\]/.test(href);
  return URL.parse(href)?.protocol === "https:";
}

export const VIDEO_ID = /^[\w-]{11}$/;

/** Mã video từ link YouTube; link nơi khác trả null. */
export function youtubeId(link: string): string | null {
  const url = URL.parse(link.trim());
  if (url?.protocol !== "https:") return null;
  const host = url.hostname.replace(/^(www|m)\./, "");
  const [, first = "", second = ""] = url.pathname.split("/");
  const id =
    host === "youtu.be"
      ? first
      : host !== "youtube.com" && host !== "youtube-nocookie.com"
        ? ""
        : first === "watch"
          ? (url.searchParams.get("v") ?? "")
          : ["shorts", "embed", "live"].includes(first)
            ? second
            : "";
  return VIDEO_ID.test(id) ? id : null;
}
