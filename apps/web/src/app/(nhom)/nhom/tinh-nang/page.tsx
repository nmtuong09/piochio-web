import { listTeamItems } from "@piochio/adapters";
import { AREAS, GRADES, SUBJECTS } from "@piochio/contracts";
import type { Metadata } from "next";
import { requireAdmin } from "@/app/viewer";
import { FeatureTable } from "@/features/team/feature-table";
import { kindName } from "@/features/team/kind-name";
import { server } from "@/server/context";
import { isOff, offTools } from "@/server/tool-switches";

export const metadata: Metadata = { title: "Tính năng hệ thống" };

// Khung khu nhóm đọc cookie, chấp nhận chờ server.
export const instant = false;

const LABELS: Record<string, string> = { ...GRADES, ...SUBJECTS, ...AREAS };
const names = (...codes: string[][]) =>
  codes
    .flat()
    .map((code) => LABELS[code] ?? code)
    .join(", ");

export default async function FeaturesPage() {
  await requireAdmin();
  const market = (await listTeamItems(server().db)).map((item) => ({
    slug: item.slug,
    title: item.title,
    summary: item.summary ?? "",
    kind: kindName(item.type, item.appGroup),
    audience: [names(item.grades), names(item.subjects, item.areas)].filter(Boolean).join(" · "),
    status: item.status,
    off: isOff(item),
  }));
  return <FeatureTable off={offTools()} market={market} />;
}
