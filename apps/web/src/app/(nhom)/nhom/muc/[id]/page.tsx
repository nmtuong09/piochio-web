import type { Metadata } from "next";
import { ItemForm } from "@/features/team/item-form";

export const metadata: Metadata = { title: "Sửa mục" };
// Khu nhóm đọc cookie và params, chấp nhận chờ server.
export const instant = false;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ItemForm key={id} slug={id} />;
}
