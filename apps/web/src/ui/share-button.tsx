"use client";

import { useState } from "react";
import { Icon } from "@/art/icon";
import { copyText } from "@/lib/copy";
import { type TrackEvent, track } from "@/lib/track";
import { Button } from "./button";
import { Dialog } from "./dialog";
import { showToast } from "./toast";

/** Chia sẻ: chép link, Facebook, Zalo. `path` là đường dẫn trong trang, bắt đầu bằng "/". */
export function ShareButton({
  path,
  label = "Chia sẻ",
  size = "large",
  content,
}: {
  path: string;
  label?: string;
  size?: "normal" | "large";
  /** Mã bài hoặc mục, gửi kèm sự kiện chia sẻ. */
  content?: { post_id: string } | { item_id: string };
}) {
  const [url, setUrl] = useState<string | null>(null);
  const copy = async () =>
    showToast(
      (await copyText(url ?? ""))
        ? "Đã chép link."
        : "Chưa chép được, thầy cô chọn link rồi chép tay.",
    );
  const shared = (channel: TrackEvent["share"]["channel"]) => {
    if (content) track("share", { ...content, channel });
  };
  const open = (target: string) => window.open(target, "_blank", "noopener,noreferrer");
  return (
    <>
      <Button variant="outline" size={size} onClick={() => setUrl(location.origin + path)}>
        <Icon name="chia" />
        {label}
      </Button>
      <Dialog open={url !== null} onClose={() => setUrl(null)} title="Chia sẻ">
        <p>Người nhận mở được ngay, không cần tài khoản.</p>
        <label className="o" style={{ margin: "16px 0 0" }}>
          <span className="sr">Link</span>
          <input type="text" readOnly value={url ?? ""} />
        </label>
        <div className="hang">
          <Button
            onClick={() => {
              shared("link");
              copy();
            }}
          >
            Chép link
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              shared("facebook");
              open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url ?? "")}`);
            }}
          >
            Facebook
          </Button>
          {/* Zalo không có địa chỉ chia sẻ công khai cho web: chép link rồi mở Zalo để dán. */}
          <Button
            variant="outline"
            onClick={() => {
              shared("zalo");
              copy();
              open("https://chat.zalo.me/");
            }}
          >
            Zalo
          </Button>
          <Button variant="text" onClick={() => setUrl(null)}>
            Đóng
          </Button>
        </div>
      </Dialog>
    </>
  );
}
