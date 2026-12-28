import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getViewer } from "@/app/viewer";
import { PostArticle } from "@/features/blog/post-article";
import { Comments } from "@/features/community/comments";
import { findItem, findPost } from "@/mock";
import { commentsFor } from "@/mock/community-feedback";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

type Props = { params: Promise<{ slug: string }> };

/** Bài chưa đăng hoặc đã ẩn chỉ thành viên nhóm xem được. */
async function loadPost({ params }: Props) {
  const { slug } = await params;
  const post = findPost(slug);
  const viewer = await getViewer();
  if (!post || (post.status !== "published" && viewer.kind !== "member")) notFound();
  return { post, viewer };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { post } = await loadPost(props);
  return { title: post.title, description: post.summary };
}

export default async function PostPage(props: Props) {
  const { post, viewer } = await loadPost(props);
  const items = post.items
    .map((slug) => findItem(slug))
    .filter((item) => item?.status === "published")
    .filter((item) => item !== undefined);
  return (
    <PostArticle post={post} items={items}>
      <Comments
        key={`${post.slug}-${viewer.kind}`}
        initial={commentsFor(post.slug)}
        viewer={viewer}
      />
    </PostArticle>
  );
}
