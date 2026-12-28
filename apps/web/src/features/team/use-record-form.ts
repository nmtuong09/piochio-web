"use client";

/** Phần chung của hai biểu mẫu: tìm bản đang sửa, nhớ slug hiện tại và chỗ còn thiếu. */
import type { Gap, SaveIntent } from "@piochio/contracts";
import { notFound } from "next/navigation";
import { useRef, useState } from "react";

export function useRecord<T extends { slug: string }>(list: T[], slug: string | null) {
  // Slug đổi khi đăng lần đầu, nên chỉ xét "có tồn tại không" lúc mở trang.
  const [exists] = useState(() => slug === null || list.some((entry) => entry.slug === slug));
  if (!exists) notFound();
  const current = useRef(slug);
  return { record: list.find((entry) => entry.slug === current.current), current };
}

export function useGaps() {
  const [result, setResult] = useState<{ gaps: Gap[]; intent: SaveIntent }>({
    gaps: [],
    intent: "publish",
  });
  return [result, setResult] as const;
}

export function intentOf(event: React.BaseSyntheticEvent | undefined): SaveIntent {
  const button = (event?.nativeEvent as SubmitEvent | undefined)?.submitter;
  return (button as HTMLButtonElement | null)?.value === "draft" ? "draft" : "publish";
}

export const savedMessage = (intent: SaveIntent) =>
  intent === "publish" ? "Đã đăng. Người xem lại nhận email báo." : "Đã lưu nháp";
