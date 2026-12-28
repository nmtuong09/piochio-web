import type { Metadata } from "next";
import { PostForm } from "@/features/team/post-form";

export const metadata: Metadata = { title: "Sửa bài" };
// Khu nhóm đọc cookie và params, chấp nhận chờ server.
export const instant = false;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PostForm key={id} slug={id} />;
}
