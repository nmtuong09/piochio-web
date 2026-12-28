"use client";

import { type ReactNode, useState } from "react";
import { Icon } from "@/art/icon";
import { UseLink } from "@/lib/use-link";

/** Tranh dựng sẵn ở máy chủ rồi truyền vào, để mã vẽ tranh không phải tải xuống trình duyệt. */
export function ItemGallery({
  use,
  cover,
  pictures,
  openHref,
  openLabel,
}: {
  use: { id: string; slug: string };
  cover: ReactNode;
  pictures: { name: string; large: ReactNode; small: ReactNode }[];
  openHref: string | null;
  openLabel: string;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const shown = picked === null ? cover : (pictures[picked]?.large ?? cover);
  return (
    <div>
      <div className="anh">
        {shown}
        {openHref && (
          <UseLink use={use} href={openHref} aria-label={openLabel}>
            <i>
              <Icon name="phat" />
            </i>
          </UseLink>
        )}
      </div>
      {pictures.length >= 2 && (
        <div className="anhnho">
          {pictures.map((picture, index) => (
            <button
              key={picture.name}
              type="button"
              aria-label={`Ảnh ${index + 1}`}
              aria-current={index === (picked ?? 0) ? "true" : undefined}
              onClick={() => setPicked(index)}
            >
              {picture.small}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
