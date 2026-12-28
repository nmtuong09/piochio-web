"use client";

import { Icon } from "@/art/icon";
import type { Item } from "@/mock";
import { Button, LinkButton } from "@/ui/button";
import { showToast } from "@/ui/toast";
import { markUsed } from "./mark-used";

const openLabel = (item: Item) => {
  if (item.toolKey === "game-workshop") return "Mở Xưởng";
  if (item.toolKey === "video") return "Làm phim";
  if (item.toolKey === "exam") return "Soạn đề";
  if (item.toolKey === "lesson") return "Mở mẫu soạn bài";
  return item.appGroup === "lab" ? "Làm thí nghiệm" : "Chơi ngay";
};

/** Nút chính của mục: mở ứng dụng, hoặc tải file với học liệu. */
export function ItemAction({ item, wide }: { item: Item; wide?: boolean }) {
  if (item.type === "material") {
    return (
      <Button
        size="large"
        wide={wide}
        onClick={() => {
          markUsed(item.slug);
          showToast("Bản thật sẽ tải file về máy ở bước này");
        }}
      >
        <Icon name="tai" />
        Tải về
      </Button>
    );
  }
  return (
    <LinkButton href={`/cho/${item.slug}/mo`} size="large" wide={wide}>
      <Icon name="phat" />
      {openLabel(item)}
    </LinkButton>
  );
}
