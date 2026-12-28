/** Ô xem trước khi dán link: ảnh, tiêu đề, mô tả của đúng trang (FR-BL-03). */
import "server-only";
import type { Metadata } from "next";
import photos from "@/art/photos.json";
import { server } from "./context";

/** Facebook, Zalo không đọc SVG: trang không có ảnh thì dùng ảnh PNG mặc định. */
const DEFAULT_IMAGE = "/mau/chia-se.png";
const PHOTOS: Record<string, string> = photos;

export function shareMeta({
  path,
  title,
  description,
  image,
  article,
}: {
  path: string;
  title: string;
  description: string;
  /** Đường dẫn ảnh, hoặc tên tranh trong code. */
  image: string;
  article?: boolean;
}): Metadata {
  const base = server().env.APP_ORIGIN;
  const src = image.startsWith("/") ? image : PHOTOS[image];
  const picture = !src || src.endsWith(".svg") ? DEFAULT_IMAGE : src;
  const url = new URL(path, base).href;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: article ? "article" : "website",
      siteName: "Piochio",
      locale: "vi_VN",
      url,
      title,
      description,
      images: [new URL(picture, base).href],
    },
    twitter: { card: "summary_large_image" },
  };
}
