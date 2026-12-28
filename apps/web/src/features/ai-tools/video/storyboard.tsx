"use client";

import { storyboard } from "@/mock/ai-results";
import { Button } from "@/ui/button";
import { Editable } from "../editable";
import { SceneArt } from "./video-art";

export function Storyboard({ onAccept, onBack }: { onAccept: () => void; onBack: () => void }) {
  return (
    <>
      <h1 tabIndex={-1}>Xem phân cảnh trước nhé</h1>
      <p className="phu" style={{ margin: "10px 0 24px" }}>
        Phân cảnh mẫu, bản thật sẽ viết theo nội dung thầy cô gửi. Sửa chữ ngay trong ô. AI chỉ vẽ
        hình sau khi thầy cô đồng ý.
      </p>
      <ol className="canhp">
        {storyboard.map(([name, text, time], i) => (
          <li key={name}>
            <SceneArt index={i} />
            <Editable as="b" label={`Tên cảnh ${i + 1}`} value={name} onChange={() => {}} />
            <Editable label={`Nội dung cảnh ${i + 1}`} value={text} onChange={() => {}} />
            <small>{time}</small>
          </li>
        ))}
      </ol>
      <div className="hang">
        <Button size="large" onClick={onAccept}>
          Đồng ý, làm tiếp
        </Button>
        <Button variant="text" onClick={onBack}>
          Sửa lại yêu cầu
        </Button>
      </div>
    </>
  );
}
