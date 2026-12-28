"use client";

import { formatDate } from "@/mock";
import type { Film } from "@/mock/account";
import { Button, LinkButton } from "@/ui/button";
import { showToast } from "@/ui/toast";

const download = () => showToast("Bản thật sẽ tải file về máy ở bước này");

/** Phim đã làm, trình bày như danh sách ở khu của nhóm. */
export function FilmList({ films }: { films: Film[] }) {
  return (
    <section style={{ marginTop: 44 }}>
      <h2>Phim của thầy cô</h2>
      <p className="phu" style={{ margin: "6px 0 14px" }}>
        Phim giữ 30 ngày rồi xóa.
      </p>
      {films.length === 0 ? (
        <>
          <p className="phu">Chưa có phim nào.</p>
          <LinkButton href="/cho/lam-phim-ngan" variant="outline">
            Làm phim ngắn
          </LinkButton>
        </>
      ) : (
        <ul className="viec">
          {films.map((film) => (
            <li key={film.id}>
              <div className="hang giua">
                <b>{film.title}</b>
                <span className="phu nho">{formatDate(film.requestedAt)}</span>
              </div>
              <p style={{ margin: "8px 0" }}>
                {film.length}.{" "}
                {film.status === "making" ? "Đang làm, xong sẽ có email báo." : "Đã xong."}
              </p>
              {film.daysLeft !== undefined && film.daysLeft <= 3 && (
                <p className="bao v">
                  Còn {film.daysLeft} ngày nữa phim bị xóa. Thầy cô tải về máy nhé.
                </p>
              )}
              {film.status === "done" && (
                <div className="hang">
                  <Button onClick={download}>Tải phim</Button>
                  <Button variant="outline" onClick={download}>
                    Tải phụ đề
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
