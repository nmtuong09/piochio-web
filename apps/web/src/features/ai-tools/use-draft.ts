"use client";

import { draftKey } from "@piochio/contracts";
import { useEffect } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";

/** Khách chưa đăng nhập: nháp chỉ sống trong tab này, để qua được vòng đăng nhập. */
const GUEST = "khach";

/**
 * Nháp biểu mẫu chỉ nằm trên máy thầy cô, khóa theo mã tài khoản. Đăng nhập xong thì chữ gõ lúc
 * còn là khách được chuyển sang tài khoản đó.
 */
export function useDraft<V extends FieldValues>(
  tool: string,
  form: UseFormReturn<V>,
  defaults: V,
  userId: string | undefined,
) {
  const key = draftKey(userId ?? GUEST, tool);
  useEffect(() => {
    const store = () => (userId ? localStorage : sessionStorage);
    try {
      const guestKey = draftKey(GUEST, tool);
      const typedAsGuest = userId ? sessionStorage.getItem(guestKey) : null;
      if (typedAsGuest) {
        localStorage.setItem(key, typedAsGuest);
        sessionStorage.removeItem(guestKey);
      }
      const saved = store().getItem(key);
      if (saved) form.reset({ ...defaults, ...JSON.parse(saved) });
    } catch {
      // Nháp hỏng hoặc trình duyệt chặn bộ nhớ: dùng biểu mẫu trống.
    }
    const watch = form.watch((values, { name }) => {
      if (!name) return;
      try {
        store().setItem(key, JSON.stringify(values));
      } catch {
        // Không lưu được thì thôi, chữ vẫn còn trên trang.
      }
    });
    return () => watch.unsubscribe();
  }, [key, tool, userId, form, defaults]);

  return function clear() {
    try {
      (userId ? localStorage : sessionStorage).removeItem(key);
    } catch {}
    form.reset(defaults);
  };
}
