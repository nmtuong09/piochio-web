"use client";

import { useState } from "react";
import { BodyDialog } from "./body-dialog";
import { ReportForm } from "./report-form";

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
