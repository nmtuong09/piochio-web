"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect } from "react";
import { setPage } from "./track";

/**
 * Nạp công cụ đo (Google Analytics). Tắt tín hiệu quảng cáo, gửi địa chỉ trang bỏ phần sau dấu "?"
 * để không lộ từ khóa tìm kiếm. Trang xem lại có mã bí mật trong địa chỉ nên không nạp.
 */
export function Analytics({ id }: { id: string }) {
  const pathname = usePathname();
  const hidden = pathname.startsWith("/xem-lai");
  // Tự báo từng lượt xem, vì chuyển trang trong web không tải lại.
  // biome-ignore lint/correctness/useExhaustiveDependencies: đổi địa chỉ là một lượt xem mới
  useEffect(() => {
    if (hidden) return;
    setPage();
    window.gtag?.("event", "page_view");
  }, [pathname, hidden]);
  if (hidden) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} />
      <Script id="do-luong">{`
        window.dataLayer = window.dataLayer || [];
        window.gtag = function () { dataLayer.push(arguments); };
        gtag("js", new Date());
        gtag("config", "${id}", {
          allow_google_signals: false,
          allow_ad_personalization_signals: false,
          send_page_view: false,
        });
      `}</Script>
    </>
  );
}
