"use client";

import { draftKey } from "@piochio/contracts";
import { useEffect } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";
import { MOCK_USER_ID } from "../../mock/ai-results";

/** Nháp biểu mẫu chỉ nằm trên máy thầy cô. */
export function useDraft<V extends FieldValues>(tool: string, form: UseFormReturn<V>, defaults: V) {
  const key = draftKey(MOCK_USER_ID, tool);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved) form.reset({ ...defaults, ...JSON.parse(saved) });
    } catch {
      // Nháp hỏng hoặc trình duyệt chặn bộ nhớ: dùng biểu mẫu trống.
    }
    const watch = form.watch((values, { name }) => {
      if (!name) return;
      try {
        localStorage.setItem(key, JSON.stringify(values));
      } catch {
        // Không lưu được thì thôi, chữ vẫn còn trên trang.
      }
    });
    return () => watch.unsubscribe();
  }, [key, form, defaults]);

  return function clear() {
    try {
      localStorage.removeItem(key);
    } catch {}
    form.reset(defaults);
  };
}
