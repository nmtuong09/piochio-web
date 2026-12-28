// nhanvat.js ghi đè một phần tranh của art.js, phải nạp cùng để server và trình duyệt vẽ giống nhau.
import "./mau/nhanvat.js";
import { tranhSvg } from "./mau/art.js";
import photos from "./photos.json";
import { StaticSvg } from "./static-svg";

const PHOTOS: Record<string, string> = photos;

/** Tranh của một mục: ảnh chụp nếu có, không thì tranh vẽ. */
export function Art({ name, alt = "" }: { name: string; alt?: string }) {
  const src = PHOTOS[name];
  // Ảnh minh họa đã nén sẵn, kích thước do CSS khung quyết định.
  // biome-ignore lint/performance/noImgElement: chưa cần next/image cho ảnh tĩnh nhỏ
  if (src) return <img src={src} alt={alt} />;
  const markup = tranhSvg(name, "").replace(' aria-hidden="true"', "");
  return alt ? (
    <span role="img" aria-label={alt} style={{ display: "contents" }}>
      <StaticSvg markup={markup} />
    </span>
  ) : (
    <StaticSvg markup={tranhSvg(name, "")} />
  );
}
