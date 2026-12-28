import Link from "next/link";
import { Art } from "@/art/art";

export type ItemCardData = {
  href: string;
  theme: string;
  art: string;
  kindLabel: string;
  isTrial: boolean;
  title: string;
  summary: string;
  audience: string;
  usage: string;
  hasAi: boolean;
  action: string;
};

export function ItemCard({ item }: { item: ItemCardData }) {
  return (
    <article className={`the ${item.theme}`}>
      <div className="bia">
        <Art name={item.art} />
        <span className="goc">{item.kindLabel}</span>
        {item.isTrial && <span className="goc thu">Bản thử</span>}
      </div>
      <h3>
        <Link href={item.href}>{item.title}</Link>
      </h3>
      <p>{item.summary}</p>
      <div className="meta">
        <span>
          {item.audience}
          <br />
          <span className="phu">{item.usage}</span>
          {item.hasAi && (
            <>
              {" "}
              <span className="nhanai">Có AI</span>
            </>
          )}
        </span>
        <span className="bam" aria-hidden="true">
          {item.action}
        </span>
      </div>
    </article>
  );
}

export type PostCardData = {
  href: string;
  art: string;
  category: string;
  title: string;
  summary: string;
  date: string;
};

export function PostCard({ post, size }: { post: PostCardData; size?: "lon" | "ngang" }) {
  return (
    <article className={`bai ${size ?? ""}`.trim()}>
      <div className="bia">
        <Art name={post.art} />
      </div>
      <div>
        <p className="cm">{post.category}</p>
        <h3>
          <Link href={post.href}>{post.title}</Link>
        </h3>
        <p className="phu mt">{post.summary}</p>
        <p className="phu nho">{post.date}</p>
      </div>
    </article>
  );
}

export function ToolCard({
  href,
  theme,
  art,
  title,
  input,
  output,
  inputLabel = "Thầy cô đưa",
  action = "Dùng thử",
  isTrial = false,
}: {
  href: string;
  theme: string;
  art: string;
  title: string;
  input: string;
  output: string;
  inputLabel?: string;
  action?: string;
  isTrial?: boolean;
}) {
  return (
    <article className={`cc ${theme}`}>
      <div className="bia">
        <Art name={art} />
        {isTrial && <span className="goc thu">Bản thử</span>}
      </div>
      <h3>
        <Link href={href}>{title}</Link>
      </h3>
      <dl>
        <div>
          <dt>{inputLabel}</dt>
          <dd>{input}</dd>
        </div>
        <div>
          <dt>Nhận về</dt>
          <dd>{output}</dd>
        </div>
      </dl>
      <span className="bam" aria-hidden="true">
        {action}
      </span>
    </article>
  );
}

export function ExperimentCard({
  href,
  theme,
  art,
  subject,
  question,
  name,
  adjustable,
  grades,
  isTrial,
}: {
  href: string;
  theme: string;
  art: string;
  subject: string;
  question: string;
  name: string;
  adjustable: string;
  grades: string;
  isTrial: boolean;
}) {
  return (
    <article className={`tn ${theme}`}>
      <div className="bia">
        <Art name={art} />
        <span className="goc">{subject}</span>
        {isTrial && <span className="goc thu">Bản thử</span>}
      </div>
      <h3>
        <Link href={href}>{question}</Link>
      </h3>
      <p>
        <b>{name}</b>
        <br />
        Đổi được: {adjustable.charAt(0).toLocaleLowerCase("vi") + adjustable.slice(1)}
      </p>
      <div className="meta">
        <span>{grades}</span>
        <span className="bam" aria-hidden="true">
          Thử
        </span>
      </div>
    </article>
  );
}
