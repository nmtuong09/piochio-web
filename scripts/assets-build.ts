// Dựng model bằng Blender rồi nén: pnpm assets:build <tên> [tên…] (không tên thì dựng tất cả).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";

const blender =
  process.env.BLENDER_BIN || "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe";
if (!existsSync(blender)) {
  throw new Error(`Không thấy Blender ở ${blender}. Đặt BLENDER_BIN trong .env.`);
}

const registered = Object.keys(JSON.parse(readFileSync("assets/limits.json", "utf8")));
const names = process.argv.slice(2).length ? process.argv.slice(2) : registered;
mkdirSync("assets/raw", { recursive: true });
mkdirSync("assets/build", { recursive: true });

function run(command: string, args: string[], name: string): void {
  const result = spawnSync(command, args, { encoding: "utf8" });
  const log = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  // Blender thoát mã 0 cả khi script Python lỗi.
  if (result.status !== 0 || log.includes("Traceback (most recent call last)")) {
    throw new Error(`Dựng ${name} hỏng:\n${log}`);
  }
}

for (const name of names) {
  if (!registered.includes(name)) throw new Error(`${name} chưa có trong assets/limits.json`);
  const raw = `assets/raw/${name}.glb`;
  const built = `assets/build/${name}.glb`;
  run(blender, ["-b", "--factory-startup", "-P", `assets/models/${name}.py`, "--", raw], name);
  // Tắt gộp nút, gộp lưới và bảng màu để code còn tìm được từng phần theo tên.
  const off = ["flatten", "join", "palette", "simplify", "instance"];
  run(
    process.execPath,
    [
      "node_modules/@gltf-transform/cli/bin/cli.js",
      "optimize",
      raw,
      built,
      "--compress",
      "meshopt",
      "--texture-compress",
      "webp",
      ...off.flatMap((step) => [`--${step}`, "false"]),
    ],
    name,
  );
  console.log(`${built}: ${(statSync(built).size / 1024).toFixed(1)} KB`);
}
