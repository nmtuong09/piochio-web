"use client";

import Link from "next/link";
import { useState } from "react";
import { Art } from "@/art/art";
import { Icon } from "@/art/icon";

export function ItemGallery({
  art,
  title,
  images,
  openHref,
  openLabel,
}: {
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
          <Link href={openHref} aria-label={openLabel}>
            <i>
              <Icon name="phat" />
            </i>
          </Link>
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
