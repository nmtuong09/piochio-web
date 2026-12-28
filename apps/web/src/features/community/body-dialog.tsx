"use client";

import { type ComponentProps, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Dialog } from "@/ui/dialog";

/** Hộp thoại đặt ở `body` như bản mẫu, để không ăn kiểu chữ của khối đang chứa nút mở. */
export function BodyDialog(props: ComponentProps<typeof Dialog>) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready ? createPortal(<Dialog {...props} />, document.body) : null;
}
