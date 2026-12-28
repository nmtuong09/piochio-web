"use client";

import { useRef, useState } from "react";
import type { Scene3d } from "@/art/mau/canh3d.js";
import { Button } from "@/ui/button";
import { Confetti } from "./confetti";
import { SceneStage } from "./scene-stage";

export function WheelGame({ art }: { art: string }) {
  const [number, setNumber] = useState<number | null>(null);
  const [spinning, setSpinning] = useState(false);
  const scene = useRef<Scene3d | null>(null);

  const spin = () => {
    const done = (value: number) => {
      setNumber(value);
      setSpinning(false);
    };
    if (!scene.current) return done(1 + Math.floor(Math.random() * 40));
    setSpinning(true);
    scene.current.quay(done);
  };

  return (
    <SceneStage
      kind="quay"
      art={art}
      onScene={(ready) => {
        scene.current = ready;
      }}
      celebrate={number !== null && !spinning ? <Confetti /> : null}
    >
      <p className="cauhoi">Mời bạn số</p>
      <p className="sogoi" aria-live="polite">
        {spinning ? "…" : (number ?? "?")}
      </p>
      <Button size="large" disabled={spinning} onClick={spin}>
        Quay
      </Button>
    </SceneStage>
  );
}
