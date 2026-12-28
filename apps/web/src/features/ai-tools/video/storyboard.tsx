"use client";

import type { Scene } from "@piochio/contracts";
import { useState } from "react";
import { Button } from "@/ui/button";
import { Editable } from "../editable";
import { SceneArt } from "./video-art";

export function Storyboard({
  scenes: written,
  stopCosts,
  onAccept,
  onBack,
}: {
  scenes: Scene[];
  stopCosts: boolean;
  onAccept: (scenes: Scene[]) => void;
  onBack: () => void;
}) {
  const [scenes, setScenes] = useState(written);
  const change = (at: number, patch: Partial<Scene>) =>
    setScenes((all) => all.map((scene, i) => (i === at ? { ...scene, ...patch } : scene)));
  return (
    <>
      <h1 tabIndex={-1}>Xem phân cảnh trước nhé</h1>
      <p className="phu" style={{ margin: "10px 0 24px" }}>
        Sửa chữ ngay trong ô. AI chỉ vẽ hình sau khi thầy cô đồng ý.
      </p>
      <ol className="canhp">
        {scenes.map(({ name, text, time }, i) => (
          // Số cảnh không đổi trong lúc sửa nên vị trí làm khóa được.
          // biome-ignore lint/suspicious/noArrayIndexKey: tên cảnh sửa được
          <li key={i}>
            <SceneArt index={i} />
            <Editable
              as="b"
              label={`Tên cảnh ${i + 1}`}
              value={name}
              onChange={(value) => change(i, { name: value })}
            />
            <Editable
              label={`Nội dung cảnh ${i + 1}`}
              value={text}
              onChange={(value) => change(i, { text: value })}
            />
            <small>{time}</small>
          </li>
        ))}
      </ol>
      <div className="hang">
        <Button size="large" onClick={() => onAccept(scenes)}>
          Đồng ý, làm tiếp
        </Button>
        <Button variant="text" onClick={onBack}>
          Sửa lại yêu cầu
        </Button>
      </div>
      {stopCosts && (
        <p className="phu nho">
          Hôm nay thầy cô đã dừng phim nhiều lần. Bấm "Sửa lại yêu cầu" thì mất lượt phim tuần này.
        </p>
      )}
    </>
  );
}
