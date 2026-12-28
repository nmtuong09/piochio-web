// Dựng phim mẫu cho bộ làm phim giả lập bằng HyperFrames: node assets/film/build.mjs
// HyperFrames (Apache-2.0) chỉ chạy lúc dựng, gọi qua npx, không là thư viện của dự án. Cần FFmpeg.
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const VERSION = "0.10.80";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const out = join(repo, "packages/adapters/src/ai/sample.mp4");
const work = mkdtempSync(join(tmpdir(), "phim-"));
const { banVo } = await import(new URL("../../apps/web/src/art/mau/nhanvat.js", import.meta.url));

const page = readFileSync(join(repo, "assets/film/index.html"), "utf8")
  .replace("/*MASCOT*/", () => banVo("vui", ""))
  .replace("/*MASCOT2*/", () => banVo("vui", ""));
writeFileSync(join(work, "index.html"), page);
for (const subset of ["latin", "vietnamese"]) {
  const file = `baloo2-${subset}.woff2`;
  copyFileSync(join(repo, "packages/game-kit/fonts", file), join(work, file));
}
copyFileSync(join(repo, "games/cat-banh/card.webp"), join(work, "vi-du.webp"));

const env = {
  // biome-ignore lint/style/noProcessEnv: công cụ dựng phim cần PATH của máy
  ...process.env,
  DO_NOT_TRACK: "1",
  HYPERFRAMES_NO_TELEMETRY: "1",
  HYPERFRAMES_NO_UPDATE_CHECK: "1",
};
function run([bin, ...args], shell = false) {
  const done = spawnSync(bin, args, { cwd: work, env, stdio: "inherit", shell });
  if (done.status !== 0) throw new Error(`Lệnh hỏng: ${bin} ${args.join(" ")}`);
}
run(["npx", "--yes", `hyperframes@${VERSION}`, "render", ".", "-o", "goc.mp4", "-f", "25"], true);
// Thu nhỏ cho nhẹ; bỏ tiếng vì phim mẫu không có lời.
run([
  "ffmpeg",
  "-y",
  "-loglevel",
  "error",
  "-i",
  "goc.mp4",
  "-vf",
  "scale=640:360",
  "-c:v",
  "libx264",
  "-crf",
  "26",
  "-pix_fmt",
  "yuv420p",
  "-movflags",
  "+faststart",
  "-an",
  out,
]);
rmSync(work, { recursive: true, force: true });
console.log(`${out}: ${(statSync(out).size / 1024).toFixed(0)} KB`);
