"use client";

import { useState } from "react";
import { Art } from "@/art/art";

/** YouTube chỉ nạp khi bấm, qua địa chỉ không đặt cookie theo dõi. */
export function VideoBlock({ videoId }: { videoId: string }) {
  const [playing, setPlaying] = useState(false);
  if (playing) {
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
    <button type="button" className="video" onClick={() => setPlaying(true)}>
      <Art name="lop-hoc" />
      <span className="phat">
        <span>
          <i>
            <svg viewBox="0 0 20 20" width="34" fill="var(--chinh)" aria-hidden="true">
              <path d="M6 3l11 7-11 7z" />
            </svg>
          </i>
          Xem video hướng dẫn
        </span>
      </span>
    </button>
  );
}
