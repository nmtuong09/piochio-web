"use client";

import { isWorking, type VideoJobView } from "@piochio/contracts";
import { downloadFilm, type FilmLinks } from "@/lib/film-links";
import { formatDate } from "@/mock";
import { Button, LinkButton } from "@/ui/button";
import { showToast } from "@/ui/toast";

const download = async (id: string, kind: keyof FilmLinks) => {
  if (!(await downloadFilm(id, kind)))
    showToast("Chưa tải được. Thầy cô tải lại trang rồi thử lại.");
};

const STATE = (film: VideoJobView) =>
  isWorking(film.status)
    ? "Đang làm, xong sẽ có email báo."
    : film.status === "waiting_review"
      ? "Đang chờ thầy cô xem phân cảnh."
      : "Đã xong.";

/** Số ngày còn giữ, tính tới lúc dựng trang. */
const daysLeft = (expiresAt: string, now: number) =>
  Math.max(0, Math.ceil((Date.parse(expiresAt) - now) / 86_400_000));

/** Phim đã làm, trình bày như danh sách ở khu của nhóm. */
export function FilmList({ films, now }: { films: VideoJobView[]; now: number }) {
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
          {films.map((film) => {
            const left = film.expiresAt ? daysLeft(film.expiresAt, now) : undefined;
            return (
              <li key={film.id}>
                <div className="hang giua">
                  <b>{film.title}</b>
                  <span className="phu nho">{formatDate(film.createdAt.slice(0, 10))}</span>
                </div>
                <p style={{ margin: "8px 0" }}>
                  {film.length}. {STATE(film)}
                </p>
                {left !== undefined && left <= 3 && (
                  <p className="bao v">Còn {left} ngày nữa phim bị xóa. Thầy cô tải về máy nhé.</p>
                )}
                {film.status === "done" && (
                  <div className="hang">
                    <Button onClick={() => download(film.id, "video")}>Tải phim</Button>
                    <Button variant="outline" onClick={() => download(film.id, "subtitle")}>
                      Tải phụ đề
                    </Button>
                  </div>
                )}
                {film.status !== "done" && (
                  <LinkButton href="/cho/lam-phim-ngan/mo" variant="outline">
                    Xem tiến độ
                  </LinkButton>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
