"use client";

import { useRef, useState } from "react";
import { Mascot } from "@/art/figures";
import type { Scene3d } from "@/art/mau/canh3d.js";
import { Button } from "@/ui/button";
import { Confetti } from "./confetti";
import { SceneStage } from "./scene-stage";
import type { Question } from "./types";

export function QuizGame({
  questions,
  kind,
  art,
}: {
  questions: Question[];
  kind: string;
  art: string;
}) {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const scene = useRef<Scene3d | null>(null);
  const question = questions[index];
  // Thuyền và đối đầu cập nhật ngay khi trả lời; cảnh khác đổi khi sang câu.
  const [sceneState, setSceneState] = useState<Record<string, unknown>>(() => ({
    c: 0,
    d: 0,
    da: kind === "ca" ? questions[0]?.[1] : undefined,
  }));
  const live = kind === "thuyen" || kind === "doidau";

  const answer = (choice: number) => {
    if (!question || picked !== null) return;
    const right = choice === question[2];
    setPicked(choice);
    if (right) setScore(score + 1);
    if (live) setSceneState({ d: score + (right ? 1 : 0), c: index + 1 });
    if (kind === "ca" && right) scene.current?.dung(choice);
    if (right) scene.current?.vui?.();
    else scene.current?.buon?.();
  };
  const next = () => {
    setPicked(null);
    setIndex(index + 1);
    const following = questions[index + 1];
    if (following && !live) {
      setSceneState({ c: index + 1, d: score, da: kind === "ca" ? following[1] : undefined });
    }
  };
  const restart = () => {
    setIndex(0);
    setScore(0);
    setPicked(null);
    setSceneState({ c: 0, d: 0, da: kind === "ca" ? questions[0]?.[1] : undefined });
  };
  const celebrate = !question || picked === question[2] ? <Confetti /> : null;

  return (
    <SceneStage
      kind={kind}
      art={art}
      state={sceneState}
      onPick={kind === "ca" ? answer : undefined}
      onScene={(ready) => {
        scene.current = ready;
      }}
      celebrate={celebrate}
    >
      {question ? (
        <>
          <p className="diem">
            <span>
              Câu {index + 1} trên {questions.length}
            </span>
            <span>Đúng {score}</span>
          </p>
          <p className="cauhoi">{question[0]}</p>
          <div className="dapan">
            {question[1].map((choice, i) => (
              <button
                key={choice}
                type="button"
                disabled={picked !== null}
                className={
                  picked === null
                    ? undefined
                    : i === question[2]
                      ? "dung"
                      : i === picked
                        ? "sai"
                        : ""
                }
                onClick={() => answer(i)}
              >
                {choice}
              </button>
            ))}
          </div>
          <div className="traloi">
            <p className="phanhoi" aria-live="polite">
              {picked === null ? (
                kind === "ca" && "Chạm vào con cá để câu."
              ) : (
                <>
                  <b>{picked === question[2] ? "Đúng rồi!" : "Chưa đúng, xem lại nhé"}</b>
                  {question[3]}
                </>
              )}
            </p>
            {picked !== null && (
              <Button size="large" onClick={next}>
                Tiếp
              </Button>
            )}
          </div>
        </>
      ) : (
        <div className="xong">
          <Mascot pose="vui" className="nhay" />
          <h2>
            Đúng {score} trên {questions.length} câu
          </h2>
          <p>
            {score === questions.length
              ? "Giỏi quá, không sai câu nào."
              : "Chơi lại để đúng hết nhé."}
          </p>
          <Button size="large" onClick={restart}>
            Chơi lại
          </Button>
        </div>
      )}
    </SceneStage>
  );
}
