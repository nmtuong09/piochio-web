"use client";

import { useEffect, useRef, useState } from "react";
import type { Scene3d } from "@/art/mau/canh3d.js";
import { Confetti } from "./confetti";
import { SceneStage } from "./scene-stage";

const SHAPES = ["khối vuông", "khối cầu", "khối trụ"];
const capital = (text: string) => text.charAt(0).toLocaleUpperCase("vi") + text.slice(1);

/** Bé chạm đúng khối được gọi tên; làm được bằng cảnh 3D hoặc bằng nút chữ. */
export function ShapeGame({ art }: { art: string }) {
  const [target, setTarget] = useState(0);
  const [message, setMessage] = useState("");
  const scene = useRef<Scene3d | null>(null);
  const right = message.startsWith("Đúng");

  useEffect(() => {
    if (!right) return;
    const timer = setTimeout(() => {
      setTarget((value) => (value + 1) % SHAPES.length);
      setMessage("");
    }, 2000);
    return () => clearTimeout(timer);
  }, [right]);

  const touch = (index: number) => {
    if (right) return;
    if (index === target) {
      scene.current?.nhay(index);
      setMessage("Đúng rồi, bé giỏi quá!");
    } else {
      scene.current?.lac(index);
      setMessage("Gần đúng rồi, bé thử lại nhé.");
    }
  };

  return (
    <SceneStage
      kind="hinh"
      art={art}
      state={{ c: target }}
      onPick={touch}
      onScene={(ready) => {
        scene.current = ready;
      }}
      celebrate={right ? <Confetti /> : null}
    >
      <p className="cauhoi">
        Bé chạm vào <b>{SHAPES[target]}</b>
      </p>
      <div className="dapan ba3">
        {SHAPES.map((shape, i) => (
          <button key={shape} type="button" onClick={() => touch(i)}>
            {capital(shape)}
          </button>
        ))}
      </div>
      <p className="phanhoi" aria-live="polite">
        {message || "Chạm thẳng vào khối trên màn hình cũng được."}
      </p>
    </SceneStage>
  );
}
