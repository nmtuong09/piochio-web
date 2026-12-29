"use client";

import { useEffect, useState } from "react";

/** Xem học liệu ngay trên trang. File Word, PowerPoint được máy chủ đổi sang PDF ở lần xem đầu. */
export function ItemPreview({ id, title }: { id: string; title: string }) {
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const url = `/api/items/${id}/download?xem`;

  useEffect(() => {
    let open = true;
    // HEAD: chờ máy chủ làm xong bản xem và biết có xem được không, trước khi đặt khung.
    fetch(url, { method: "HEAD" })
      .then((response) => response.ok)
      .catch(() => false)
      .then((ok) => {
        if (open) setState(ok ? "ready" : "failed");
      });
    return () => {
      open = false;
    };
  }, [url]);

  return (
    <section className="xemfile">
      <h2>Xem tài liệu</h2>
      {state === "loading" && <p role="status">Đang chuẩn bị bản xem…</p>}
      {state === "failed" && (
        <p>Chưa xem trước được file này. Thầy cô bấm Tải về để mở trên máy.</p>
      )}
      {state === "ready" && (
        <>
          <p>
            <a className="dam" href={url} target="_blank" rel="noopener">
              Mở toàn màn hình
            </a>
          </p>
          {/* Ẩn cột ảnh thu nhỏ, cho trang vừa bề ngang khung. */}
          <iframe className="xemkhung" src={`${url}#navpanes=0&view=FitH`} title={`Xem ${title}`} />
        </>
      )}
    </section>
  );
}
