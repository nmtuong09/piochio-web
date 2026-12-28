import type { Item } from "@/data/types";

const BY_SLUG: Record<string, string> = {
  "doi-dau-kien-thuc": "doidau",
  "doan-nhanh-cung-live": "live",
  "ban-be-hinh-khoi": "hinh",
  "vong-quay-goi-so": "quay",
};
const BY_QUIZ: Record<string, string> = { thuyen: "thuyen", ps: "banh", van: "ca", anh: "traicay" };

/** Tên cảnh 3D của một game. */
export function sceneKind(item: Item): string {
  const quiz = item.player === "thuyen" ? "thuyen" : (item.quiz ?? "");
  return BY_SLUG[item.slug] ?? BY_QUIZ[quiz] ?? "live";
}
