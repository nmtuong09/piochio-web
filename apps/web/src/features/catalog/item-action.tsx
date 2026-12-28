"use client";

import { Icon } from "@/art/icon";
import type { Item } from "@/data/types";
import { recordUse } from "@/lib/record-use";
import { UseLink } from "@/lib/use-link";
import { Button } from "@/ui/button";
import { buttonVariants } from "@/ui/button-variants";
import { showToast } from "@/ui/toast";

const openLabel = (item: Item) => {
  if (item.toolKey === "game-workshop") return "Mở Xưởng";
  if (item.toolKey === "video") return "Làm phim";
  if (item.toolKey === "exam") return "Soạn đề";
  if (item.toolKey === "lesson") return "Mở mẫu soạn bài";
  return item.appGroup === "lab" ? "Làm thí nghiệm" : "Chơi ngay";
};

async function download(item: Item) {
  recordUse(item);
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
  } catch {
    showToast("Chưa tải được file. Thầy cô thử lại, hoặc báo cho nhóm.");
  }
}

/** Nút chính của mục: mở ứng dụng, hoặc tải file với học liệu. */
export function ItemAction({ item, wide }: { item: Item; wide?: boolean }) {
  if (item.type === "material") {
    return (
      <Button size="large" wide={wide} onClick={() => download(item)}>
        <Icon name="tai" />
        Tải về
      </Button>
    );
  }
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
