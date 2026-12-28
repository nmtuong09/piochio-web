"use client";

import type { RatingInput } from "@piochio/contracts";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { send } from "@/lib/send";
import { Button } from "@/ui/button";
import { showToast } from "@/ui/toast";
import type { Viewer } from "@/ui/viewer";
import { BodyDialog } from "./body-dialog";
import { LoginDialog } from "./login-dialog";
import { useHasUsed } from "./use-has-used";

// Biểu mẫu kéo theo thư viện kiểm dữ liệu: chỉ tải khi mở hộp thoại.
const RatingForm = dynamic(() => import("./rating-form").then((m) => m.RatingForm));

/** Nút "Viết đánh giá": giáo viên phải dùng mục rồi mới chấm được. */
export function RatingButton({
  itemId,
  slug,
  itemTitle,
  isApp,
  viewer,
  used: recorded,
  mine,
}: {
  itemId: string;
  slug: string;
  itemTitle: string;
  isApp: boolean;
  viewer: Viewer;
  /** Máy chủ đã ghi tài khoản này dùng mục. */
  used: boolean;
  mine?: RatingInput | undefined;
}) {
  const [open, setOpen] = useState(false);
  // Vừa bấm tải ngay tại trang thì máy chủ chưa dựng lại trang: tin dấu ở trình duyệt.
  const justUsed = useHasUsed(slug);
  const locked = viewer.kind === "teacher" && !recorded && !justUsed;
  const router = useRouter();
  const close = () => setOpen(false);
  if (viewer.kind === "member") {
    return <p className="phu">Thành viên nhóm không chấm sao cho mục của nhóm.</p>;
  }
  return (
    <>
      <Button variant="outline" disabled={locked} onClick={() => setOpen(true)}>
        {mine ? "Sửa đánh giá" : "Viết đánh giá"}
      </Button>
      {locked && (
        <p className="phu nho" style={{ marginTop: 8 }}>
          {isApp ? "Chơi thử" : "Tải"} mục này một lần rồi thầy cô chấm được.
        </p>
      )}
      {viewer.kind === "guest" ? (
        <LoginDialog open={open} onClose={close} action="đánh giá" />
      ) : (
        <BodyDialog open={open} onClose={close} title="Đánh giá">
          <p>{itemTitle}</p>
          <RatingForm
            initial={mine}
            onSend={async (rating) => {
              const sent = await send("PUT", `/api/items/${itemId}/rating`, rating);
              if (!sent.ok) return showToast(sent.message);
              close();
              showToast("Đã gửi đánh giá");
              router.refresh();
            }}
          />
        </BodyDialog>
      )}
    </>
  );
}
