"use client";

import { useState } from "react";
import { Art } from "@/art/art";
import { showToast } from "@/ui/toast";

/** YouTube chỉ nạp khi bấm. Dữ liệu giả chưa có mã video nên chỉ báo như bản mẫu. */
export function VideoBlock({ videoId }: { videoId?: string }) {
  const [playing, setPlaying] = useState(false);
  if (playing && videoId) {
    return (
      <iframe
        className="video"
        src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1`}
        title="Video hướng dẫn"
        allow="autoplay; encrypted-media; fullscreen"
        allowFullScreen
      />
    );
  }
  return (
    <button
      type="button"
      className="video"
      onClick={() =>
        videoId ? setPlaying(true) : showToast("Bản thật sẽ phát video YouTube tại chỗ")
      }
    >
      <Art name="lop-hoc" />
      <span className="phat">
        <span>
          <i>
            <svg viewBox="0 0 20 20" width="34" fill="var(--chinh)" aria-hidden="true">
              <path d="M6 3l11 7-11 7z" />
            </svg>
          </i>
          Xem video hướng dẫn, 1 phút 20 giây
        </span>
      </span>
    </button>
  );
}
