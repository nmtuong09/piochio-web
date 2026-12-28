import { POST_CATEGORIES } from "@piochio/contracts";
import type { ReactNode } from "react";
import { Art } from "@/art/art";
import { formatDate, type Item, type Post } from "@/mock";
import { Breadcrumb, Wrap } from "@/ui/layout";
import { ShareButton } from "@/ui/share-button";
import { PostBody } from "./post-body";

/** `children` là phần dưới bài (bình luận), do trang ghép vào. */
export function PostArticle({
  post,
  items,
  children,
}: {
  post: Post;
  items: Item[];
  children: ReactNode;
}) {
  return (
    <Wrap>
      <article className="doc">
        <Breadcrumb
          trail={[
            { label: "Blog", href: "/blog" },
            { label: POST_CATEGORIES[post.category], href: `/blog?cm=${post.category}` },
          ]}
        />
        <h1>{post.title}</h1>
        <p className="phu">
          Nhóm Piochio, {formatDate(post.publishedAt)}
          {post.hasAiContent && (
            <>
              {" "}
              <span className="nhanai">Có nội dung AI</span>
            </>
          )}
        </p>
        <div className="bia2">
          <Art name={post.art} />
        </div>
        <PostBody post={post} items={items} />
        <div className="hang">
          <ShareButton path={`/blog/${post.slug}`} label="Chia sẻ bài này" size="normal" />
        </div>
        {children}
      </article>
    </Wrap>
  );
}
