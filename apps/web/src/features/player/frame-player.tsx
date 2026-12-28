"use client";

import type { AiToolKey } from "@piochio/contracts";
import { TellTeam } from "@/lib/tell-team";
import { Button } from "@/ui/button";
import type { Viewer } from "@/ui/viewer";
import { useAiBridge } from "./ai-bridge";
import { AppFrame } from "./app-frame";
import { LoadError } from "./load-error";

/** Ứng dụng trong khung, kèm khung lỗi có nút thử lại và báo cho nhóm. */
export function FramePlayer({
  itemId,
  aiKey,
  viewer,
  ...frame
}: {
  itemId: string;
  /** Công cụ AI mà ứng dụng này được gọi, nếu có. */
  aiKey?: AiToolKey | undefined;
  viewer: Viewer;
  kind: "file" | "link";
  src: string;
  title: string;
  open?: string;
}) {
  const bridge = useAiBridge(aiKey, viewer);
  return (
    <>
      <AppFrame
        {...frame}
        onRequest={bridge.onRequest}
        error={(retry) => (
          <LoadError
            retry={<Button onClick={retry}>Thử lại</Button>}
            report={<TellTeam itemId={itemId} className="nut vien" />}
          />
        )}
      />
      {bridge.dialog}
    </>
  );
}
