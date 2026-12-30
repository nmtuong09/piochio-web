"use client";

import { aiRequest, appMessage, type FrameMessage } from "@piochio/contracts";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import type { AiAsk, AiReply } from "./ai-bridge";

/** File tải lên và link ngoài chạy trong khung cô lập (kế hoạch 7.1, frontend mục 6). */
// allow-modals: để ứng dụng lưu PDF bằng lệnh in (album chuyến đi).
const SANDBOX = {
  file: "allow-scripts allow-modals",
  link: "allow-scripts allow-same-origin allow-forms allow-popups",
};

export function AppFrame({
  kind,
  src,
  title,
  open,
  error,
  onRequest,
}: {
  kind: "file" | "link";
  src: string;
  title: string;
  /** Mở thẳng một thí nghiệm. */
  open?: string;
  error: (retry: () => void) => ReactNode;
  /** Ứng dụng nhờ gọi AI. Không truyền thì tin nhắn đó bị bỏ qua. */
  onRequest?: ((ask: AiAsk, reply: AiReply) => void) | undefined;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  // File từ app-host tự báo "đã tới". Khung nạp xong mà không có tin này là trang lỗi.
  const served = useRef(false);
  const verdict = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(verdict.current), []);
  const [round, setRound] = useState(0);
  // Chỉ gắn khung sau khi trang đã chạy, để không lỡ sự kiện nạp xong.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Khung cô lập có origin "null" nên gửi bằng "*": không gửi gì bí mật.
  const send = useCallback((message: FrameMessage) => {
    frame.current?.contentWindow?.postMessage(message, "*");
  }, []);

  const ready = useCallback(() => {
    clearTimeout(verdict.current);
    setState("ready");
    if (open) send({ type: "piochio:open", slug: open });
  }, [open, send]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const source = frame.current?.contentWindow;
      if (!source || event.source !== source) return;
      const ask = aiRequest.safeParse(event.data);
      if (ask.success) {
        // Link ngoài phải còn đúng địa chỉ đã mở; file cô lập thì origin là "null".
        const origin = kind === "link" ? new URL(src).origin : "null";
        if (event.origin === origin) {
          const target = kind === "link" ? origin : "*";
          onRequest?.(ask.data, (result) => source.postMessage(result, target));
        }
        return;
      }
      const message = appMessage.safeParse(event.data);
      if (!message.success) return;
      if (message.data.type === "piochio:served") served.current = true;
      else ready();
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
  }, [ready, send, kind, src, onRequest]);

  const loaded = () => {
    if (kind === "link" || served.current) return ready();
    // Tin nhắn của khung có thể tới sau sự kiện nạp xong một chút.
    clearTimeout(verdict.current);
    verdict.current = setTimeout(() => (served.current ? ready() : setState("failed")), 1000);
  };

  // Quá 10 giây chưa mở được thì hiện khung lỗi.
  useEffect(() => {
    if (state !== "loading") return;
    const timer = setTimeout(() => setState("failed"), 10_000);
    return () => clearTimeout(timer);
  }, [state]);

  if (state === "failed") {
    return error(() => {
      served.current = false;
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
          onLoad={loaded}
        />
      )}
      {state === "loading" && (
        <p className="dangmo dam" role="status">
          Đang mở ứng dụng…
        </p>
      )}
    </div>
  );
}
