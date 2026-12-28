"use client";

import Link from "next/link";
import { Fragment, type ReactNode, useEffect, useRef, useState } from "react";
import { Mascot } from "@/art/figures";
import { Icon } from "@/art/icon";
import { LinkButton } from "@/ui/button";

export type PlayerState = "tai" | "loi" | undefined;

/** Khung trình chơi: thanh trên, sân chơi, dòng "Không chạy được?" luôn hiện. */
export function PlayerShell({
  title,
  theme,
  backHref,
  selfHref,
  state,
  report,
  errorReport,
  children,
}: {
  title: string;
  theme: string;
  backHref: string;
  selfHref: string;
  state: PlayerState;
  report: ReactNode;
  errorReport: ReactNode;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(0);
  const [slow, setSlow] = useState(false);

  // "Đang mở" quá 10 giây thì hiện khung lỗi.
  useEffect(() => {
    if (state !== "tai") return;
    const timer = setTimeout(() => setSlow(true), 10_000);
    return () => clearTimeout(timer);
  }, [state]);

  const fullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else root.current?.requestFullscreen?.();
  };

  let body = <Fragment key={round}>{children}</Fragment>;
  if (state === "loi" || slow) {
    body = (
      <div className="san">
        <div style={{ textAlign: "center" }} role="alert">
          <div style={{ maxWidth: 180, margin: "0 auto 10px" }}>
            <Mascot />
          </div>
          <h2>Ứng dụng chưa mở được</h2>
          <p style={{ margin: "8px 0 20px" }}>Thầy cô thử lại, hoặc báo cho nhóm.</p>
          <div className="hang" style={{ justifyContent: "center" }}>
            <LinkButton href={selfHref}>Thử lại</LinkButton>
            {errorReport}
          </div>
        </div>
      </div>
    );
  } else if (state === "tai") {
    body = (
      <div className="san">
        <p className="dam" role="status">
          Đang mở ứng dụng…
        </p>
      </div>
    );
  }

  return (
    <div className={`choi ${theme}`} ref={root}>
      <div className="thanh">
        <Link href={backHref} aria-label="Quay lại">
          <span style={{ width: 20 }}>
            <Icon name="lui" />
          </span>
          <span className="an">Quay lại</span>
        </Link>
        <h1>{title}</h1>
        <button type="button" onClick={fullscreen} aria-label="Toàn màn hình">
          <span style={{ width: 20 }}>
            <Icon name="to" />
          </span>
          <span className="an">Toàn màn hình</span>
        </button>
      </div>
      {body}
      <div className="day">
        <span>Không chạy được?</span>
        <button type="button" onClick={() => setRound(round + 1)}>
          Thử lại
        </button>
        {report}
      </div>
    </div>
  );
}
