import { gradeTheme } from "@piochio/contracts";
import { Art } from "@/art/art";
import type { Item, Post } from "@/data/types";
import { LinkButton } from "@/ui/button";
import { VideoBlock } from "./video-block";

/** Quy ước của dữ liệu mẫu: "*" là tiêu đề, "-" là danh sách ngăn bằng "|". */
function Block({ text }: { text: string }) {
  if (text.startsWith("*")) return <h2>{text.slice(1)}</h2>;
  if (!text.startsWith("-")) return <p>{text}</p>;
  return (
    <ol>
      {text
        .slice(1)
        .split("|")
        .map((line) => (
          <li key={line}>{line}</li>
        ))}
    </ol>
  );
}

/** Khối mở ứng dụng của các mục gắn với bài. */
function OpenItems({ items }: { items: Item[] }) {
  return items.map((item) => (
    <div key={item.slug} className={`dungngay ${gradeTheme(item.grades)}`}>
      <div className="bia">
        <Art name={item.art} />
      </div>
      <div>
        <h3 aria-level={2}>{item.title}</h3>
        <p className="phu">{item.summary}</p>
      </div>
      <LinkButton href={`/cho/${item.slug}`}>
        {item.type === "app" ? "Chơi ngay" : "Xem học liệu"}
      </LinkButton>
    </div>
  ));
}

export function PostBody({ post, items }: { post: Post; items: Item[] }) {
  const [first = "", ...rest] = post.body;
  return (
    <div className="noidung">
      <Block text={first} />
      <OpenItems items={items} />
      {post.hasVideo && <VideoBlock />}
      {rest.map((text) => (
        <Block key={text} text={text} />
      ))}
      {post.body.length > 3 && <OpenItems items={items} />}
    </div>
  );
}
