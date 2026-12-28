"use client";

import { useEffect } from "react";
import { track } from "@/lib/track";

/** Chỉ API ghi được cookie phiên, nên hỏi một lần để phiên được gia hạn khi còn dùng. */
export function KeepSession() {
  useEffect(() => {
    // Phải đọc hết câu trả lời, không thì yêu cầu treo mãi ở trình duyệt.
    fetch("/api/auth/get-session")
      .then((response) => response.text())
      .catch(() => {});
  }, []);
  return null;
}

/** Vừa tạo tài khoản thì địa chỉ có `?moi=1`: ghi sự kiện đăng ký một lần rồi bỏ tham số. */
export function SignUpTracker() {
  useEffect(() => {
    const url = new URL(location.href);
    if (url.searchParams.get("moi") !== "1") return;
    url.searchParams.delete("moi");
    history.replaceState(history.state, "", url);
    // Đợi công cụ đo nạp xong.
    setTimeout(() => track("sign_up", {}), 1000);
  }, []);
  return null;
}
