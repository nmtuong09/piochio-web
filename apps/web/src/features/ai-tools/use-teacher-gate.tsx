"use client";

import { useState } from "react";
import { TeacherDialog } from "../../lib/teacher-dialog";
import type { Viewer } from "../../ui/viewer";

/** Chặn lần gọi AI của tài khoản chưa xác nhận là giáo viên, xác nhận xong chạy tiếp. */
export function useTeacherGate<V>(viewer: Viewer, action: (values: V) => void) {
  const [confirmed, setConfirmed] = useState(false);
  const [waiting, setWaiting] = useState<{ values: V }>();
  const blocked = viewer.kind === "teacher" && !viewer.confirmed && !confirmed;
  return {
    run: (values: V) => (blocked ? setWaiting({ values }) : action(values)),
    dialog: blocked && (
      <TeacherDialog
        open={waiting !== undefined}
        onClose={() => setWaiting(undefined)}
        onConfirmed={() => {
          setConfirmed(true);
          setWaiting(undefined);
          if (waiting) action(waiting.values);
        }}
      />
    ),
  };
}
