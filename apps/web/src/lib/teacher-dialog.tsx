"use client";

import { useState } from "react";
import { Button } from "../ui/button";
import { Dialog } from "../ui/dialog";
import { sendAccount } from "./send-account";

/** BR-10: tài khoản chưa xác nhận là giáo viên thì hỏi đúng ô này trước khi gọi AI. */
export function TeacherDialog({
  open,
  onClose,
  onConfirmed,
}: {
  open: boolean;
  onClose: () => void;
  onConfirmed: () => void;
}) {
  const [checked, setChecked] = useState(false);
  const [problem, setProblem] = useState("");
  const send = async () => {
    if (!checked) return setProblem("Thầy cô đánh dấu ô xác nhận rồi bấm lại.");
    const failed = await sendAccount("/api/account/consent", { teacher: true });
    if (failed) return setProblem(failed);
    onConfirmed();
  };
  return (
    <Dialog open={open} onClose={onClose} title="Xác nhận để dùng AI">
      <label className="tich">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => setChecked(event.target.checked)}
        />
        <span>Tôi từ 18 tuổi trở lên và là giáo viên.</span>
      </label>
      {problem && (
        <p className="loi" role="alert">
          {problem}
        </p>
      )}
      <div className="hang">
        <Button onClick={send}>Xác nhận</Button>
        <Button variant="outline" onClick={onClose}>
          Để sau
        </Button>
      </div>
    </Dialog>
  );
}
