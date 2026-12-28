import { canSeePost } from "@piochio/core";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getActor, getViewer } from "@/app/viewer";
import { PostArticle } from "@/features/blog/post-article";
import { Comments } from "@/features/community/comments";
import { getPost } from "@/server/blog";
import { getPublishedItems } from "@/server/catalog";
import { commentViews } from "@/server/community-views";
import { shareMeta } from "@/server/share-meta";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (post?.status !== "published") return {};
  return shareMeta({
    path: `/blog/${post.slug}`,
    title: post.title,
    description: post.summary,
    image: post.art,
    article: true,
  });
}

/** Bài chưa đăng hoặc đã ẩn chỉ thành viên nhóm xem được. */
export default async function PostPage({ params }: Props) {
  const post = await getPost((await params).slug);
  const viewer = await getViewer();
  if (!post || !canSeePost(post.status, viewer)) notFound();
  // Nút mở ứng dụng chỉ hiện với mục đang đăng.
  const items = await getPublishedItems(post.items);
  return (
    <PostArticle post={post} items={items}>
      {/* Bài chưa đăng thì chưa có chỗ bình luận. */}
      {post.status === "published" && (
        <Comments
          postId={post.id}
          comments={await commentViews(post.id, await getActor())}
          viewer={viewer}
        />
      )}
    </PostArticle>
  );
}
