"use client";

import { useEffect, useRef, useState } from "react";

const DEFAULT = "/mau/mac-dinh.svg";

/** Ảnh có sẵn; tải hỏng thì đổi sang tranh mặc định (FR-CHO-01). */
export function Photo({ src, alt }: { src: string; alt: string }) {
  const image = useRef<HTMLImageElement>(null);
  const [broken, setBroken] = useState(false);
  // Ảnh có thể đã hỏng trước khi trang kịp nghe sự kiện.
  useEffect(() => {
    if (image.current?.complete && image.current.naturalWidth === 0) setBroken(true);
  }, []);
  return (
    // Ảnh minh họa đã nén sẵn, kích thước do CSS khung quyết định.
    // biome-ignore lint/performance/noImgElement: chưa cần next/image cho ảnh tĩnh nhỏ
    <img ref={image} src={broken ? DEFAULT : src} alt={alt} onError={() => setBroken(true)} />
  );
}
