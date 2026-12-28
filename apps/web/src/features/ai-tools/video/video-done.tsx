"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { type VideoJobView, videoEditSchema } from "@piochio/contracts";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Icon } from "@/art/icon";
import { downloadFilm, type FilmLinks, filmLinks } from "@/lib/film-links";
import { Button } from "@/ui/button";
import { Field } from "@/ui/field";
import { showToast } from "@/ui/toast";

export function VideoDone({
  job,
  onEdit,
  onNew,
}: {
  job: VideoJobView;
  onEdit: (note: string) => void;
  onNew: () => void;
}) {
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(videoEditSchema),
    defaultValues: { t: "" },
  });
  const [links, setLinks] = useState<FilmLinks>();
  useEffect(() => {
    filmLinks(job.id).then(setLinks);
  }, [job.id]);
  // Link sống 10 phút: hết hạn giữa chừng thì xin link mới, giữ chỗ đang xem.
  const player = useRef<HTMLVideoElement>(null);
  const resume = useRef<{ at: number; playing: boolean }>(undefined);
  const renewed = useRef(0);
  const [lost, setLost] = useState(false);
  const renew = async () => {
    const film = player.current;
    // Vừa xin mà vẫn lỗi thì không phải do link hết hạn.
    if (!film || Date.now() - renewed.current < 30_000) return setLost(true);
    renewed.current = Date.now();
    resume.current = { at: film.currentTime, playing: !film.paused };
    const fresh = await filmLinks(job.id);
    if (!fresh) return setLost(true);
    // Link mới trùng link cũ thì React không đổi gì, phải tự nạp lại.
    if (fresh.video === links?.video) film.load();
    else setLinks(fresh);
  };
  const goOn = () => {
    const film = player.current;
    if (!film || !resume.current) return;
    film.currentTime = resume.current.at;
    if (resume.current.playing) film.play().catch(() => {});
    resume.current = undefined;
  };
  const download = async (kind: keyof FilmLinks) => {
    if (!(await downloadFilm(job.id, kind)))
      showToast("Chưa tải được. Thầy cô tải lại trang rồi thử lại.");
  };
  return (
    <div className="gan">
      <div>
        <h1 tabIndex={-1}>Phim đã xong</h1>
        <p className="phu" style={{ margin: "8px 0 18px" }}>
          {job.title}, {job.length}
        </p>
        {links && (
          <video
            className="manphim"
            controls
            playsInline
            preload="metadata"
            ref={player}
            src={links.video}
            onError={renew}
            onLoadedMetadata={goOn}
            aria-label={`Phim ${job.title}`}
          >
            <track kind="captions" srcLang="vi" label="Tiếng Việt" src={links.subtitle} default />
          </video>
        )}
        {lost && (
          <p className="bao v" role="alert">
            Chưa phát được phim. Thầy cô tải lại trang, hoặc bấm Tải phim.
          </p>
        )}
        {job.reviseFailed && (
          <p className="bao v" role="alert">
            Lần sửa vừa rồi chưa làm được. Phim cũ còn nguyên, thầy cô gửi lại yêu cầu được.
          </p>
        )}
        {job.revised ? (
          <p className="phu" style={{ marginTop: 24 }}>
            Phim này đã sửa một lần.
          </p>
        ) : (
          <form
            noValidate
            onSubmit={handleSubmit((values) => onEdit(values.t))}
            style={{ marginTop: 24 }}
          >
            <Field label="Muốn sửa gì thì nhắn AI" error={formState.errors.t?.message}>
              {(aria) => (
                <textarea
                  {...aria}
                  maxLength={1000}
                  style={{ minHeight: 90 }}
                  placeholder="Đổi sang giọng nữ, đọc chậm hơn ở cảnh cuối"
                  {...register("t")}
                />
              )}
            </Field>
            <Button type="submit">Gửi yêu cầu sửa</Button>
          </form>
        )}
      </div>
      <div>
        <div className="luot">
          <Button size="large" wide onClick={() => download("video")}>
            <Icon name="tai" />
            Tải phim
          </Button>
          <Button
            variant="outline"
            wide
            onClick={() => download("subtitle")}
            style={{ marginTop: 12 }}
          >
            Tải phụ đề
          </Button>
          <p className="phu nho" style={{ margin: "14px 0 0" }}>
            Phim có AI hỗ trợ. Thầy cô xem lại lời đọc và kiến thức trước khi chiếu.
          </p>
          <Button variant="text" onClick={onNew}>
            Làm phim khác
          </Button>
        </div>
      </div>
    </div>
  );
}
