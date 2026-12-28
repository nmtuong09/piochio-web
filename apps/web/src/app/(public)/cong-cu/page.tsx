import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasAiTools, ToolHub } from "@/features/ai-tools/tool-hub";
import { WishBoard } from "@/features/ai-tools/wish-board";
import { LabSection } from "@/features/lab/lab-section";
import { publishedExperiments } from "@/mock";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

export const metadata: Metadata = { title: "Công cụ AI" };

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function ToolsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const experiments = publishedExperiments();
  if (!hasAiTools() && experiments.length === 0) notFound();
  return (
    <>
      <ToolHub experiments={experiments.length} />
      <LabSection
        experiments={experiments}
        subject={one(params.mon)}
        scroll={params.phan === "tn"}
      />
      <WishBoard />
    </>
  );
}
