import { vnDay } from "@piochio/core";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getActor, getViewer } from "@/app/viewer";
import { MyDocuments } from "@/features/ai-tools/my-documents";
import { documents } from "@/server/documents";

// Trang đọc cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

export const metadata: Metadata = { title: "Bài của tôi" };

export default async function MyDocumentsPage() {
  const login = "/dang-nhap?quay=%2Fbai-cua-toi";
  if ((await getViewer()).kind === "guest") redirect(login);
  const found = await documents().list(await getActor());
  if (!found.ok) redirect(login);
  return (
    <div className="w">
      <div className="hep">
        <div className="dautrang">
          <h1 tabIndex={-1}>Bài của tôi</h1>
          <p>Giáo án và đề thầy cô đã lưu. Chỉ tài khoản này xem được trên trang.</p>
        </div>
        <MyDocuments
          rows={found.value.map(({ id, tool, title, updatedAt }) => ({
            id,
            tool,
            title,
            updated: vnDay(updatedAt),
          }))}
        />
      </div>
    </div>
  );
}
