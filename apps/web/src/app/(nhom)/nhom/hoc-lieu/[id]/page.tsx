import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireMember } from "@/app/viewer";
import { reviewersFor, teamItem } from "@/features/team/item-data";
import { ItemForm } from "@/features/team/item-form";

export const metadata: Metadata = { title: "Sửa học liệu" };
// Khu nhóm đọc cookie và params, chấp nhận chờ server.
export const instant = false;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const member = await requireMember();
  const item = await teamItem((await params).id);
  if (item?.values.type !== "material") notFound();
  // Khóa theo phiên bản: quay lại trang sau khi lưu thì biểu mẫu lấy dữ liệu mới.
  return (
    <ItemForm
      key={`${item.id}-${item.version}`}
      item={item}
      reviewers={await reviewersFor(member.name)}
    />
  );
}
