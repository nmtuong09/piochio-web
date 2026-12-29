import type { Metadata } from "next";
import { requireMember } from "@/app/viewer";
import { reviewersFor } from "@/features/team/item-data";
import { ItemForm } from "@/features/team/item-form";

export const metadata: Metadata = { title: "Tải học liệu lên" };
export const instant = false;

export default async function Page() {
  const member = await requireMember();
  return <ItemForm item={null} material reviewers={await reviewersFor(member.name)} />;
}
