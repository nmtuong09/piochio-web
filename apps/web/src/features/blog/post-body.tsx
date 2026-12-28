import { gradeTheme, type PostDoc, type PostNode } from "@piochio/contracts";
import type { ReactNode } from "react";
import { Art } from "@/art/art";
import type { Item } from "@/data/types";
import { OpenItemButton } from "./open-item-button";
import { VideoBlock } from "./video-block";

/** Dựng nội dung từ JSON đã lọc, không dùng `dangerouslySetInnerHTML`. */
function marked(node: Extract<PostNode, { type: "text" }>): ReactNode {
  return (node.marks ?? []).reduce<ReactNode>((inner, mark) => {
    if (mark.type === "bold") return <strong key={mark.type}>{inner}</strong>;
    if (mark.type === "italic") return <em key={mark.type}>{inner}</em>;
    const outside = !mark.attrs.href.startsWith("/");
    return (
      <a
        key={mark.type}
        href={mark.attrs.href}
        {...(outside && { target: "_blank", rel: "noopener noreferrer" })}
      >
        {inner}
      </a>
    );
  }, node.text);
}

// Nội dung cố định khi đã lên trang, nên dùng vị trí làm khóa.
const nodes = (list: PostNode[] = []) =>
  list.map((node, index) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: danh sách không đổi thứ tự.
    <Node key={index} node={node} />
  ));

function Node({ node }: { node: PostNode }) {
  switch (node.type) {
    case "text":
      return marked(node);
    case "hardBreak":
      return <br />;
    case "paragraph":
      return node.content?.length ? <p>{nodes(node.content)}</p> : null;
    case "heading":
      return <h2>{nodes(node.content)}</h2>;
    case "bulletList":
      return <ul>{nodes(node.content)}</ul>;
    case "orderedList":
      return <ol>{nodes(node.content)}</ol>;
    case "listItem": {
      // Một đoạn duy nhất thì bỏ thẻ p cho khớp cách dàn của bản mẫu.
      const [only, ...more] = node.content ?? [];
      return (
        <li>
          {only?.type === "paragraph" && !more.length ? nodes(only.content) : nodes(node.content)}
        </li>
      );
    }
    case "blockquote":
      return <blockquote>{nodes(node.content)}</blockquote>;
    case "image":
      return (
        <div className="bia2">
          <Art name={`/api/files/${node.attrs.fileId}`} />
        </div>
      );
    case "youtube":
      return <VideoBlock videoId={node.attrs.videoId} />;
  }
}

/** Khối mở ứng dụng của các mục gắn với bài. */
function OpenItems({ items, postId }: { items: Item[]; postId: string }) {
  return items.map((item) => (
    <div key={item.slug} className={`dungngay ${gradeTheme(item.grades)}`}>
      <div className="bia">
        <Art name={item.art} />
      </div>
      <div>
        <h3 aria-level={2}>{item.title}</h3>
        <p className="phu">{item.summary}</p>
      </div>
      <OpenItemButton postId={postId} item={{ id: item.id, slug: item.slug, type: item.type }} />
    </div>
  ));
}

export function PostBody({
  body,
  items,
  postId,
}: {
  body: PostDoc;
  items: Item[];
  postId: string;
}) {
  const [first, ...rest] = body.content;
  return (
    <div className="noidung">
      {first && <Node node={first} />}
      <OpenItems items={items} postId={postId} />
      {nodes(rest)}
      {/* Bài dài thì lặp lại khối mở ở cuối. */}
      {body.content.length > 3 && <OpenItems items={items} postId={postId} />}
    </div>
  );
}
