import type { Metadata } from "next";
import { ItemForm } from "@/features/team/item-form";

export const metadata: Metadata = { title: "Tạo mục mới" };

export default function Page() {
  return <ItemForm slug={null} />;
}
