import { AREAS, GRADES, SUBJECTS } from "@piochio/contracts";

export const TYPE_NAMES = {
  app: "Ứng dụng",
  material: "Học liệu",
  livestream: "Game livestream",
} as const;

/** Tên loại hiện ở cột "Loại". */
export function kindName(type: keyof typeof TYPE_NAMES, group: string | null) {
  if (type !== "app") return TYPE_NAMES[type];
  if (group === "lab") return "Thí nghiệm";
  return group === "ai_tool" ? "Công cụ AI" : "Trò chơi";
}

const LABELS: Record<string, string> = { ...GRADES, ...SUBJECTS, ...AREAS };
const names = (codes: string[]) => codes.map((code) => LABELS[code] ?? code).join(", ");

/** "THCS · Toán": cấp học rồi tới môn hoặc lĩnh vực. */
export const audienceName = (item: { grades: string[]; subjects: string[]; areas: string[] }) =>
  [names(item.grades), names([...item.subjects, ...item.areas])].filter(Boolean).join(" · ");
