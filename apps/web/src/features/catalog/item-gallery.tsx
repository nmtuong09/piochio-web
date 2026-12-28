"use client";

import { useState } from "react";
import { Art } from "@/art/art";
import { Icon } from "@/art/icon";
import { UseLink } from "@/lib/use-link";

export function ItemGallery({
  use,
  art,
  title,
  images,
  openHref,
  openLabel,
}: {
  use: { id: string; slug: string };
  art: string;
  title: string;
  images: string[];
  openHref: string | null;
  openLabel: string;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const shown = picked === null ? art : (images[picked] ?? art);
  return (
    <div>
      <div className="anh">
        <Art name={shown} alt={`Ảnh minh họa ${title}`} />
        {openHref && (
          <UseLink use={use} href={openHref} aria-label={openLabel}>
            <i>
              <Icon name="phat" />
            </i>
          </UseLink>
        )}
      </div>
      {images.length >= 2 && (
        <div className="anhnho">
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              aria-label={`Ảnh ${index + 1}`}
              aria-current={index === (picked ?? 0) ? "true" : undefined}
              onClick={() => setPicked(index)}
            >
              <Art name={image} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
