"use client";

import { useState } from "react";
import { Icon } from "@/art/icon";
import type { Item } from "@/data/types";
import { recordUse } from "@/lib/record-use";
import { TellTeam } from "@/lib/tell-team";
import { UseLink } from "@/lib/use-link";
import { Button } from "@/ui/button";
import { buttonVariants } from "@/ui/button-variants";

const openLabel = (item: Item) => {
  if (item.toolKey === "game-workshop") return "Mở Xưởng";
  if (item.toolKey === "video") return "Làm phim";
  if (item.toolKey === "exam") return "Soạn đề";
  if (item.toolKey === "lesson") return "Mở mẫu soạn bài";
  return item.appGroup === "lab" ? "Làm thí nghiệm" : "Chơi ngay";
};

/** Trả về `false` khi không tải được. */
async function download(item: Item) {
  recordUse(item, "item_download");
  try {
    const response = await fetch(`/api/items/${item.id}/download`);
    if (!response.ok) throw new Error(String(response.status));
    const header = response.headers.get("Content-Disposition") ?? "";
    const name = /filename\*=UTF-8''([^;]+)/.exec(header)?.[1];
    const link = document.createElement("a");
    link.href = URL.createObjectURL(await response.blob());
    link.download = name ? decodeURIComponent(name) : item.slug;
    link.click();
    URL.revokeObjectURL(link.href);
    return true;
  } catch {
    return false;
  }
}

function DownloadButton({ item, wide }: { item: Item; wide?: boolean }) {
  const [failed, setFailed] = useState(false);
  return (
    <>
      <Button size="large" wide={wide} onClick={async () => setFailed(!(await download(item)))}>
        <Icon name="tai" />
        Tải về
      </Button>
      {failed && (
        <div className="taihong" role="alert">
          <p>Chưa tải được file. Thầy cô thử lại, hoặc báo cho nhóm.</p>
          <TellTeam itemId={item.id} className="nut vien" />
        </div>
      )}
    </>
  );
}

/** Nút chính của mục: mở ứng dụng, hoặc tải file với học liệu. */
export function ItemAction({ item, wide }: { item: Item; wide?: boolean }) {
  if (item.type === "material") return <DownloadButton item={item} wide={wide} />;
  return (
    <UseLink
      use={item}
      href={`/cho/${item.slug}/mo`}
      className={buttonVariants({ size: "large", wide })}
    >
      <Icon name="phat" />
      {openLabel(item)}
    </UseLink>
  );
}
