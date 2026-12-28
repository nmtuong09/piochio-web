import type { Metadata } from "next";
import { requireMember } from "@/app/viewer";
import { attachableItems, reviewersFor } from "@/features/team/item-data";
import { PostForm } from "@/features/team/post-form";

export const metadata: Metadata = { title: "Viết bài" };
// Khu nhóm đọc cookie, chấp nhận chờ server.
export const instant = false;

export default async function Page() {
  const member = await requireMember();
  return (
    <PostForm
      post={null}
      items={await attachableItems()}
      reviewers={await reviewersFor(member.name)}
    />
  );
}
