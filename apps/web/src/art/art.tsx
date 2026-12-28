// nhanvat.js ghi đè một phần tranh của art.js, phải nạp cùng để server và trình duyệt vẽ giống nhau.
import "./mau/nhanvat.js";
import { tranhSvg } from "./mau/art.js";
import { Photo } from "./photo";
import photos from "./photos.json";
import { StaticSvg } from "./static-svg";

const PHOTOS: Record<string, string> = photos;

/** Tranh của một mục: ảnh chụp nếu có, không thì tranh vẽ. */
export function Art({ name, alt = "" }: { name: string; alt?: string }) {
  // Ảnh tải lên đi thẳng bằng đường dẫn.
  const src = name.startsWith("/") ? name : PHOTOS[name];
  if (src) return <Photo key={src} src={src} alt={alt} />;
  const markup = tranhSvg(name, "").replace(' aria-hidden="true"', "");
  return alt ? (
    <span role="img" aria-label={alt} style={{ display: "contents" }}>
      <StaticSvg markup={markup} />
    </span>
  ) : (
    <StaticSvg markup={tranhSvg(name, "")} />
  );
}
