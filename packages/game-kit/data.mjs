// Dữ liệu tính sẵn chung: hình Bạn Vở của trang chính và ảnh thay thế của chính game đang gói.
import { existsSync, readFileSync } from "node:fs";

const web = new URL("../../apps/web/", import.meta.url);

export default async function data(game) {
  const { banVo } = await import(new URL("src/art/mau/nhanvat.js", web));
  const card = new URL(`../../games/${game}/card.webp`, import.meta.url);
  // Ảnh thay thế khi máy không có WebGL: ảnh thẻ chụp từ chính cảnh (pnpm game:card).
  const poster = existsSync(card)
    ? `data:image/webp;base64,${readFileSync(card).toString("base64")}`
    : "data:,";
  return { MASCOT: banVo("vui", "nhay"), POSTER: poster };
}
