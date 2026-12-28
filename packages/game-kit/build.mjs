// Gói một game thành đúng một file HTML, không gọi mạng: node build.mjs <tên game>
// Game ở games/<tên>: index.html, src/main.ts, và build-data.mjs nếu cần dữ liệu tính sẵn.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";

const kit = dirname(fileURLToPath(import.meta.url));
const web = join(kit, "../../apps/web/src");
const read = (path) => readFileSync(path, "utf8");

// Cùng tập ký tự với phông Google mà trang chính dùng.
const RANGES = {
  latin:
    "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
  vietnamese:
    "U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB",
};
const FACES = [
  ["Baloo 2", "700 800", "baloo2"],
  ["Be Vietnam Pro", "400", "bevietnam-400"],
  ["Be Vietnam Pro", "600", "bevietnam-600"],
  ["Be Vietnam Pro", "800", "bevietnam-800"],
];

function styles() {
  const fonts = FACES.flatMap(([family, weight, file]) =>
    Object.entries(RANGES).map(([subset, range]) => {
      const base64 = readFileSync(join(kit, `fonts/${file}-${subset}.woff2`)).toString("base64");
      return `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${base64}) format("woff2");unicode-range:${range}}`;
    }),
  ).join("\n");
  // tokens.css viết bằng @theme của Tailwind; đổi thành :root để trình duyệt hiểu.
  const tokens = read(join(web, "styles/tokens.css"))
    .replaceAll(/\/\*[\s\S]*?\*\//g, "")
    .replaceAll(/@theme(\s+inline)?\s*\{/g, ":root {")
    .replaceAll(/--(color|breakpoint)-\*:\s*initial;/g, "");
  return `${fonts}\n${tokens}\n${read(join(kit, "src/game.css"))}`;
}

export async function buildGame(name) {
  if (!/^[a-z0-9-]+$/.test(name ?? "")) throw new Error("Cách dùng: pnpm game:build <tên game>");
  const root = join(kit, "../../games", name);
  if (!existsSync(join(root, "src/main.ts"))) throw new Error(`Không có game games/${name}`);

  const dataFile = join(root, "build-data.mjs");
  const data = existsSync(dataFile)
    ? await (await import(pathToFileURL(dataFile).href)).default(name)
    : {};
  const virtual = Object.entries(data)
    .map(([key, value]) => `export const ${key} = ${JSON.stringify(value)};`)
    .join("\n");

  const result = await build({
    root,
    configFile: false,
    logLevel: "warn",
    assetsInclude: ["**/*.glb"],
    plugins: [
      {
        name: "data",
        resolveId: (id) => (id === "virtual:data" ? "\0data" : null),
        load: (id) => (id === "\0data" ? virtual : null),
      },
    ],
    build: {
      write: false,
      modulePreload: false,
      rolldownOptions: { input: join(root, "src/main.ts"), output: { format: "iife" } },
    },
  });
  const { output } = Array.isArray(result) ? result[0] : result;
  if (output.length !== 1) throw new Error(`Cần đúng 1 tệp JS, được ${output.length}`);
  const js = output[0].code.replaceAll(/<\/script/gi, "<\\/script");
  const page = join(root, "src/art/page.css");
  const css = `${styles()}\n${existsSync(page) ? read(page) : ""}`;
  // Thay bằng hàm để ký tự `$` trong mã không bị hiểu là mẫu thay thế.
  const html = read(join(root, "index.html"))
    .replace("/*CSS*/", () => css)
    .replace("/*JS*/", () => js);

  const file = join(root, `dist/${name}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  console.log(`games/${name}/dist/${name}.html: ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);
  return file;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await buildGame(process.argv[2]);
