import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getActor, getViewer } from "@/app/viewer";
import { PreschoolPlanner } from "@/features/ai-tools/preschool/preschool-planner";
import { documents } from "@/server/documents";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

export const metadata: Metadata = { title: "Kế hoạch hoạt động mầm non" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function PreschoolPage({
  searchParams,
}: {
  searchParams: Promise<{ bai?: string | string[] }>;
}) {
  const viewer = await getViewer();
  const { bai } = await searchParams;
  let saved: Parameters<typeof PreschoolPlanner>[0]["saved"];
  if (typeof bai === "string" && viewer.kind !== "guest") {
    const found = UUID.test(bai) ? await documents().get(await getActor(), bai) : undefined;
    if (!found?.ok || found.value.tool !== "preschool") notFound();
    saved = { id: bai, content: found.value.content };
  }
  return (
    <div className="w">
      <PreschoolPlanner saved={saved} guest={viewer.kind === "guest"} />
    </div>
  );
}
