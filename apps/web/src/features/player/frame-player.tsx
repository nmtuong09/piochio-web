"use client";

import { TellTeam } from "@/lib/tell-team";
import { Button } from "@/ui/button";
import { AppFrame } from "./app-frame";
import { LoadError } from "./load-error";

/** Ứng dụng trong khung, kèm khung lỗi có nút thử lại và báo cho nhóm. */
export function FramePlayer({
  itemId,
  ...frame
}: {
  itemId: string;
  kind: "file" | "link";
  src: string;
  title: string;
  open?: string;
}) {
  return (
    <AppFrame
      {...frame}
      error={(retry) => (
        <LoadError
          retry={<Button onClick={retry}>Thử lại</Button>}
          report={<TellTeam itemId={itemId} className="nut vien" />}
        />
      )}
    />
  );
}
