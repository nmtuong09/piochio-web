import { POST_CATEGORIES } from "@piochio/contracts";
import type { ReactNode } from "react";
import { Art } from "@/art/art";
import type { Item } from "@/data/types";
import type { BlogPost } from "@/server/blog";
import { Breadcrumb, Wrap } from "@/ui/layout";
import { ShareButton } from "@/ui/share-button";
import { PostBody } from "./post-body";
import { ReadTracker } from "./read-tracker";

/** `children` là phần dưới bài (bình luận), do trang ghép vào. */
export function PostArticle({
  post,
  items,
  children,
}: {
  post: BlogPost;
  items: Item[];
  children: ReactNode;
}) {
  return (
    <Wrap>
      <article className="doc">
        {post.status === "published" && <ReadTracker postId={post.id} />}
        <Breadcrumb
          trail={[
            { label: "Blog", href: "/blog" },
            { label: POST_CATEGORIES[post.category], href: `/blog?cm=${post.category}` },
          ]}
        />
        <h1>{post.title || "Chưa đặt tên"}</h1>
        <p className="phu">
          {post.author}, {post.date || "bản nháp"}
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
        <PostBody body={post.body} items={items} postId={post.id} />
        <div className="hang">
          <ShareButton
            path={`/blog/${post.slug}`}
            content={{ post_id: post.id }}
            label="Chia sẻ bài này"
            size="normal"
          />
        </div>
        {children}
      </article>
    </Wrap>
  );
}
