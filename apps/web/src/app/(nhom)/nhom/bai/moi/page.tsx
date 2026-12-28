import type { Metadata } from "next";
import { PostForm } from "@/features/team/post-form";

export const metadata: Metadata = { title: "Viết bài" };

export default function Page() {
  return <PostForm slug={null} />;
}
