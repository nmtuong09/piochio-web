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
