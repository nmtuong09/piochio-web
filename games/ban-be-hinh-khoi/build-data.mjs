// Dữ liệu tính sẵn lúc đóng gói: hình Bạn Vở, ảnh thay thế và file đọc tiếng Việt (nếu có).
import { existsSync, readdirSync, readFileSync } from "node:fs";

const web = new URL("../../apps/web/", import.meta.url);
const cardFile = new URL("card.webp", import.meta.url);
const audio = new URL("audio/", import.meta.url);

export default async function data() {
  const { banVo } = await import(new URL("src/art/mau/nhanvat.js", web));
  const poster = existsSync(cardFile)
    ? `data:image/webp;base64,${readFileSync(cardFile).toString("base64")}`
    : "data:,";
  // Thả khoi-vuong.mp3, khoi-cau.mp3, khoi-tru.mp3 vào audio/ rồi đóng gói lại.
  const files = existsSync(audio) ? readdirSync(audio).filter((file) => file.endsWith(".mp3")) : [];
  const voices = Object.fromEntries(
    files.map((file) => [
      file.slice(0, -4),
      `data:audio/mpeg;base64,${readFileSync(new URL(file, audio)).toString("base64")}`,
    ]),
  );
  return { MASCOT: banVo("vui", "nhay"), POSTER: poster, VOICES: voices };
}
