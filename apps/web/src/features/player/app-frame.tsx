"use client";

import { appMessage, type FrameMessage } from "@piochio/contracts";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";

/** File tải lên và link ngoài chạy trong khung cô lập (kế hoạch 7.1, frontend mục 6). */
const SANDBOX = {
  file: "allow-scripts",
  link: "allow-scripts allow-same-origin allow-forms allow-popups",
};

export function AppFrame({
  kind,
  src,
  title,
  open,
  error,
}: {
  kind: "file" | "link";
  src: string;
  title: string;
  /** Mở thẳng một thí nghiệm. */
  open?: string;
  error: (retry: () => void) => ReactNode;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "slow">("loading");
  const [round, setRound] = useState(0);
  // Chỉ gắn khung sau khi trang đã chạy, để không lỡ sự kiện nạp xong.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Khung cô lập có origin "null" nên gửi bằng "*": không gửi gì bí mật.
  const send = useCallback((message: FrameMessage) => {
    frame.current?.contentWindow?.postMessage(message, "*");
  }, []);

  const ready = useCallback(() => {
    setState("ready");
    if (open) send({ type: "piochio:open", slug: open });
  }, [open, send]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
      if (appMessage.safeParse(event.data).success) ready();
    };
    const onHide = () => {
      if (document.hidden) send({ type: "piochio:pause" });
    };
    window.addEventListener("message", onMessage);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("message", onMessage);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [ready, send]);

  // Quá 10 giây chưa mở được thì hiện khung lỗi.
  useEffect(() => {
    if (state !== "loading") return;
    const timer = setTimeout(() => setState("slow"), 10_000);
    return () => clearTimeout(timer);
  }, [state]);

  if (state === "slow") {
    return error(() => {
      setState("loading");
      setRound(round + 1);
    });
  }
  return (
    <div className="san khungapp">
      {mounted && (
        <iframe
          key={round}
          ref={frame}
          src={src}
          title={title}
          sandbox={SANDBOX[kind]}
          allow="fullscreen"
          referrerPolicy="no-referrer"
          onLoad={ready}
        />
      )}
      {state === "loading" && (
        <p className="dangmo dam" role="status">
          Đang mở ứng dụng…
        </p>
      )}
      {kind === "link" && (
        <p className="ghi">
          <a href={src} target="_blank" rel="noopener noreferrer">
            Mở tab mới
          </a>
        </p>
      )}
    </div>
  );
}
