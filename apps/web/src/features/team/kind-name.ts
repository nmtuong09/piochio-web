import type { ItemFormValues } from "@piochio/contracts";

export const TYPE_NAMES = {
  app: "Ứng dụng",
  material: "Học liệu",
  livestream: "Game livestream",
} as const;

/** Tên loại hiện ở cột "Loại". */
export function kindName({ type, group }: ItemFormValues) {
  if (type !== "app") return TYPE_NAMES[type];
  if (group === "1") return "Thí nghiệm";
  return group === "2" ? "Công cụ AI" : "Trò chơi";
}
