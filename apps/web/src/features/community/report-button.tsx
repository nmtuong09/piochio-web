"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { BodyDialog } from "./body-dialog";

// Biểu mẫu kéo theo thư viện kiểm dữ liệu: chỉ tải khi mở hộp thoại.
const ReportForm = dynamic(() => import("./report-form").then((m) => m.ReportForm));

/** Nút mở hộp thoại báo cáo. Nơi nào bắt đăng nhập trước thì tự chặn (xem `ReportLink`). */
export function ReportButton({
  subject,
  label,
  className = "lien",
}: {
  subject: string;
  label: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {label}
      </button>
      <BodyDialog open={open} onClose={close} title="Báo cáo">
        <p>{subject}</p>
        <ReportForm onClose={close} />
      </BodyDialog>
    </>
  );
}
