"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";

/**
 * Nạp công cụ đo (Google Analytics). Tắt tín hiệu quảng cáo, gửi địa chỉ trang bỏ phần sau dấu "?"
 * để không lộ từ khóa tìm kiếm. Trang xem lại có mã bí mật trong địa chỉ nên không nạp.
 */
export function Analytics({ id }: { id: string }) {
  const pathname = usePathname();
  if (pathname.startsWith("/xem-lai")) return null;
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
          page_location: location.origin + location.pathname,
        });
      `}</Script>
    </>
  );
}
