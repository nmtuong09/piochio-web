"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef } from "react";
import { marketHref, parseFilters } from "./filters";

/**
 * Đổi ô lọc là đổi địa chỉ ngay. Không có JavaScript thì các ô vẫn thuộc biểu mẫu GET `loc-form`
 * và gửi đi bằng nút "Lọc".
 */
export function FilterScope({ href, children }: { href: string; children: ReactNode }) {
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);

  // Địa chỉ đổi vì bấm liên kết (Xóa lọc, nút lùi) thì ô đang đánh dấu phải theo địa chỉ.
  useEffect(() => {
    if (!href) return;
    for (const input of root.current?.querySelectorAll<HTMLInputElement>("input[type=checkbox]") ??
      []) {
      input.checked = input.defaultChecked;
    }
  }, [href]);

  const sheet = () => root.current?.querySelector<HTMLElement>("#loc");
  const toggle = (open: boolean) => {
    sheet()?.classList.toggle("mo2", open);
    if (open) sheet()?.querySelector("input")?.focus();
    else root.current?.querySelector<HTMLElement>("[data-filter-open]")?.focus();
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: chỉ nghe sự kiện nổi lên từ nút và ô bên trong
    <div
      ref={root}
      onChange={(event) => {
        const field = event.target as HTMLInputElement;
        if (field.form?.id !== "loc-form") return;
        const data = new FormData(field.form);
        const params = Object.fromEntries(
          [...new Set(data.keys())].map((key) => [key, data.getAll(key).map(String)]),
        );
        router.push(marketHref(parseFilters(params)), { scroll: false });
      }}
      onClick={(event) => {
        const target = event.target as HTMLElement;
        if (target.closest("[data-filter-open]")) toggle(true);
        else if (target.closest("[data-filter-close]")) toggle(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && sheet()?.classList.contains("mo2")) toggle(false);
      }}
    >
      {children}
    </div>
  );
}
