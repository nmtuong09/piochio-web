"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Art } from "@/art/art";
import type { Question } from "./types";
import { useScene } from "./use-scene";

/** Một câu chơi thử ngay trên trang chủ. Không tính lượt dùng. */
export function BoatTeaser({ question, href }: { question: Question; href: string }) {
  const [text, choices, answer, hint] = question;
  const [picked, setPicked] = useState<number | null>(null);
  const host = useRef<HTMLDivElement>(null);
  const { scene, status } = useScene(host, "thuyen", { ty: 1.6 });
  const right = picked === answer;

  useEffect(() => {
    if (status === "ready") scene.current?.dat(right ? { d: 2, c: 0.8 } : { d: 0.2, c: 0.9 });
  }, [status, right, scene]);

  return (
    <div className="choithu">
      <div className="canh" ref={host} hidden={status === "failed"} />
      {status === "failed" && (
        <div className="canh">
          <Art name="dua-thuyen" />
        </div>
      )}
      <div className="duoi">
        <p className="cauhoi">{text}</p>
        <div className="dapan">
          {choices.map((choice, i) => (
            <button
              key={choice}
              type="button"
              className={picked === i ? (right ? "dung" : "sai") : undefined}
              onClick={() => setPicked(i)}
            >
              {choice}
            </button>
          ))}
        </div>
        <p className="phanhoi" aria-live="polite">
          {picked === null && "Chọn một đáp án để thuyền đỏ tiến lên."}
          {picked !== null && !right && `Chưa đúng. ${hint}`}
          {right && (
            <>
              Đúng rồi, thuyền đỏ vượt lên! <Link href={href}>Chơi tiếp cả bài</Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
