// Hình vẽ lấy thẳng từ trang chính, tính sẵn lúc đóng gói.
import { readFileSync } from "node:fs";

const web = new URL("../../apps/web/", import.meta.url);

export default async function data() {
  const art = (file) => import(new URL(`src/art/mau/${file}`, web));
  const { banVo } = await art("nhanvat.js"); // phải nạp trước: ghi đè tranh trong art.js
  // Ảnh thay thế là đúng ảnh trang chính dùng khi máy không có WebGL.
  const photos = JSON.parse(readFileSync(new URL("src/art/photos.json", web), "utf8"));
  const photo = readFileSync(new URL(`public${photos["dua-thuyen"]}`, web)).toString("base64");
  return { MASCOT: banVo("vui", "nhay"), POSTER: `data:image/webp;base64,${photo}` };
}
