import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireMember } from "@/app/viewer";
import { attachableItems, reviewersFor, teamPost } from "@/features/team/item-data";
import { PostForm } from "@/features/team/post-form";

export const metadata: Metadata = { title: "Sửa bài" };
// Khu nhóm đọc cookie và params, chấp nhận chờ server.
export const instant = false;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const member = await requireMember();
  const post = await teamPost((await params).id);
  if (!post) notFound();
  // Khóa theo mã bài, không theo phiên bản: tự lưu không được dựng lại trình soạn đang gõ.
  return (
    <PostForm
      key={post.id}
      post={post}
      items={await attachableItems()}
      reviewers={await reviewersFor(member.name)}
    />
  );
}
