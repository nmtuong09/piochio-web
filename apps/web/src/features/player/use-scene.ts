"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import type { Scene3d } from "@/art/mau/canh3d.js";

/**
 * Dựng cảnh 3D trong `host` khi nó vào tầm nhìn, hủy khi rời trang. three.js chỉ tải lúc đó.
 * `failed` là máy không có WebGL: nơi gọi hiện ảnh thay thế.
 */
export function useScene(
  host: RefObject<HTMLElement | null>,
  kind: string | null,
  options: Record<string, unknown> = {},
) {
  const scene = useRef<Scene3d | null>(null);
  const latest = useRef(options);
  latest.current = options;
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    const element = host.current;
    if (!element || !kind) return;
    let gone = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        import("@/art/mau/canh3d.js")
          .then(({ mo }) => {
            if (gone) return;
            element.replaceChildren();
            scene.current = mo(element, kind, latest.current);
            setStatus(scene.current ? "ready" : "failed");
          })
          .catch(() => setStatus("failed"));
      },
      { rootMargin: "150px" },
    );
    observer.observe(element);
    return () => {
      gone = true;
      observer.disconnect();
      scene.current?.huy();
      scene.current = null;
      setStatus("loading");
    };
  }, [host, kind]);

  return { scene, status };
}
