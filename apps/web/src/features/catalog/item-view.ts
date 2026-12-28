import { AREAS, GRADES, gradeTheme, SUBJECTS } from "@piochio/contracts";
import type { Item } from "@/data/types";
import type { ItemCardData } from "@/ui/cards";

export const KINDS = { "tro-choi": "Trò chơi", "cong-cu": "Công cụ AI", "hoc-lieu": "Học liệu" };
export type Kind = keyof typeof KINDS;

export function itemKind(item: { type: string; appGroup: string | null }): Kind {
  if (item.appGroup === "lab" || item.appGroup === "ai_tool") return "cong-cu";
  return item.type === "material" ? "hoc-lieu" : "tro-choi";
}

export function kindLabel(item: Item): string {
  if (item.appGroup === "lab") return "Thí nghiệm";
  return item.type === "livestream" ? "Game livestream" : KINDS[itemKind(item)];
}

export const subjectLabels = (item: Item) => [
  ...item.subjects.map((code) => SUBJECTS[code]),
  ...item.areas.map((code) => AREAS[code]),
];

export const usageLabel = (useCount: number) =>
  useCount ? `${useCount.toLocaleString("vi-VN")} lượt dùng` : "Mới";

export function actionLabel(item: Item): string {
  if (item.type === "material") return "Tải";
  if (item.appGroup === "ai_tool") return "Dùng";
  return item.appGroup === "lab" ? "Thử" : "Chơi";
}

export function toItemCard(item: Item): ItemCardData {
  const subjects = subjectLabels(item);
  const grades = item.grades.map((code) => GRADES[code]).join(", ") || "Livestream";
  const subject = subjects.length > 2 ? "Nhiều môn" : subjects.join(", ");
  return {
    href: `/cho/${item.slug}`,
    theme: gradeTheme(item.grades),
    art: item.art,
    kindLabel: kindLabel(item),
    isTrial: item.betaSubject !== null,
    title: item.title,
    summary: item.summary,
    audience: [grades, subject].filter(Boolean).join(" · "),
    usage: usageLabel(item.useCount),
    hasAi: item.hasAiContent || item.callsAi,
    action: actionLabel(item),
  };
}
