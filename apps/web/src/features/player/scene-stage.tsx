"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { Art } from "@/art/art";
import type { Scene3d } from "@/art/mau/canh3d.js";
import { useScene } from "./use-scene";

/** Sân chơi: cảnh 3D, bảng câu hỏi và lớp pháo giấy. Không có WebGL thì hiện tranh. */
export function SceneStage({
  kind,
  art,
  state,
  onPick,
  onScene,
  celebrate,
  children,
}: {
  kind: string;
  art: string;
  state?: Record<string, unknown>;
  onPick?: (index: number) => void;
  onScene?: (scene: Scene3d | null) => void;
  celebrate?: ReactNode;
  children: ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const pick = useRef(onPick);
  pick.current = onPick;
  const { scene, status } = useScene(host, kind, {
    chon: (index: number) => pick.current?.(index),
  });
  const key = JSON.stringify(state ?? {});

  useEffect(() => {
    if (status !== "ready") return;
    onScene?.(scene.current);
    if (key !== "{}") scene.current?.dat(JSON.parse(key));
  }, [status, key, scene, onScene]);

  return (
    <div className="san s3">
      <div className="ba" ref={host} hidden={status === "failed"} />
      {status === "failed" && (
        <div className="ba">
          <Art name={art} />
        </div>
      )}
      <div className="bang">
        {status === "loading" && (
          <p className="dam" role="status">
            Đang mở ứng dụng…
          </p>
        )}
        {children}
      </div>
      <div className="le">{celebrate}</div>
    </div>
  );
}
