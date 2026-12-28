/** Phần chung của hai biểu mẫu: chỗ còn thiếu và nút vừa bấm. */
import type { Gap, SaveIntent } from "@piochio/contracts";
import { useState } from "react";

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
