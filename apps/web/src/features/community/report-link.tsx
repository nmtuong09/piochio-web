"use client";

import { useState } from "react";
import type { Viewer } from "@/ui/viewer";
import { LoginDialog } from "./login-dialog";
import { ReportButton } from "./report-button";
import type { ReportTarget } from "./report-form";

/** Liên kết "Báo cáo" trên trang: khách phải đăng nhập trước. */
export function ReportLink({
  viewer,
  target,
  subject,
  label,
}: {
  viewer: Viewer;
  target: ReportTarget;
  subject: string;
  label: string;
}) {
  const [asking, setAsking] = useState(false);
  if (viewer.kind !== "guest")
    return <ReportButton target={target} subject={subject} label={label} />;
  return (
    <>
      <button type="button" className="lien" onClick={() => setAsking(true)}>
        {label}
      </button>
      <LoginDialog open={asking} onClose={() => setAsking(false)} action="báo cáo" />
    </>
  );
}
