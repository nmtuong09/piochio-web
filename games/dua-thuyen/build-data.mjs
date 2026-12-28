// Dữ liệu tính sẵn lúc đóng gói: hình Bạn Vở của trang chính và ảnh thay thế.
import { existsSync, readFileSync } from "node:fs";

const web = new URL("../../apps/web/", import.meta.url);
const cardFile = new URL("card.webp", import.meta.url);

export default async function data() {
  const { banVo } = await import(new URL("src/art/mau/nhanvat.js", web));
  // Ảnh thay thế khi máy không có WebGL: ảnh thẻ chụp từ chính cảnh (pnpm game:card).
  const poster = existsSync(cardFile)
    ? `data:image/webp;base64,${readFileSync(cardFile).toString("base64")}`
    : "data:,";
  return { MASCOT: banVo("vui", "nhay"), POSTER: poster };
}

/** Bày cảnh trước khi chụp ảnh thẻ: trả lời đúng hai câu cho thuyền ra giữa. */
export async function card(page) {
  for (const answer of [2, 3]) {
    await page.click(`.dapan button:nth-child(${answer})`);
    await page.click(".nut");
  }
}
