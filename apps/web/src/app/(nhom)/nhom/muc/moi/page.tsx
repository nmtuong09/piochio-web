import type { Metadata } from "next";
import { requireMember } from "@/app/viewer";
import { reviewersFor } from "@/features/team/item-data";
import { ItemForm } from "@/features/team/item-form";

export const metadata: Metadata = { title: "Tạo mục mới" };
export const instant = false;

export default async function Page() {
  const member = await requireMember();
  return <ItemForm item={null} reviewers={await reviewersFor(member.name)} />;
}
