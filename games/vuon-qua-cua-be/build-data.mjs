// Ảnh chung, thêm file đọc số nếu có: thả 1.mp3 … 10.mp3 vào audio/ rồi đóng gói lại.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import common from "../../packages/game-kit/data.mjs";

const audio = new URL("audio/", import.meta.url);

export default async function data(game) {
  const files = existsSync(audio) ? readdirSync(audio).filter((file) => file.endsWith(".mp3")) : [];
  const voices = Object.fromEntries(
    files.map((file) => [
      file.slice(0, -4),
      `data:audio/mpeg;base64,${readFileSync(new URL(file, audio)).toString("base64")}`,
    ]),
  );
  return { ...(await common(game)), VOICES: voices };
}
