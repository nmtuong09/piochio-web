// Gói game thành đúng một file HTML: dist/dua-thuyen.html, không gọi mạng.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const root = dirname(fileURLToPath(import.meta.url));
const web = join(root, "../../apps/web/src");
const read = (path) => readFileSync(path, "utf8");

/** Câu hỏi và hình vẽ lấy thẳng từ trang chính, tính sẵn lúc đóng gói. */
async function data() {
  const art = (file) => import(new URL(`../../apps/web/src/art/mau/${file}`, import.meta.url));
  const { banVo } = await art("nhanvat.js"); // phải nạp trước: ghi đè tranh trong art.js
  // Ảnh thay thế là đúng ảnh trang chính dùng khi máy không có WebGL.
  const photos = JSON.parse(read(join(web, "art/photos.json")));
  const photo = readFileSync(join(web, "../public", photos["dua-thuyen"])).toString("base64");
  const { quizzes } = JSON.parse(read(join(web, "mock/tools.json")));
  return Object.entries({
    QUESTIONS: quizzes.thuyen,
    TRANH: `data:image/webp;base64,${photo}`,
    MASCOT: banVo("vui", "nhay"),
  })
    .map(([name, value]) => `export const ${name} = ${JSON.stringify(value)};`)
    .join("\n");
}

const virtual = await data();
const result = await build({
  root,
  configFile: false,
  logLevel: "warn",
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
    rolldownOptions: {
      input: join(root, "src/main.js"),
      output: { format: "iife" },
    },
  },
});
const { output } = Array.isArray(result) ? result[0] : result;
if (output.length !== 1) throw new Error(`Cần đúng 1 tệp JS, được ${output.length}`);
const js = output[0].code.replaceAll(/<\/script/gi, "<\\/script");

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
const fonts = FACES.flatMap(([family, weight, file]) =>
  Object.entries(RANGES).map(([subset, range]) => {
    const base64 = readFileSync(join(root, `fonts/${file}-${subset}.woff2`)).toString("base64");
    return `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${base64}) format("woff2");unicode-range:${range}}`;
  }),
).join("\n");

// tokens.css viết bằng @theme của Tailwind; đổi thành :root để trình duyệt hiểu.
const tokens = read(join(web, "styles/tokens.css"))
  .replaceAll(/\/\*[\s\S]*?\*\//g, "")
  .replaceAll(/@theme(\s+inline)?\s*\{/g, ":root {")
  .replaceAll(/--(color|breakpoint)-\*:\s*initial;/g, "");

const css = `${fonts}\n${tokens}\n${read(join(root, "src/game.css"))}`;
// Thay bằng hàm để ký tự `$` trong mã không bị hiểu là mẫu thay thế.
const html = read(join(root, "src/index.html"))
  .replace("/*CSS*/", () => css)
  .replace("/*JS*/", () => js);

mkdirSync(join(root, "dist"), { recursive: true });
writeFileSync(join(root, "dist/dua-thuyen.html"), html);
console.log(`dist/dua-thuyen.html: ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);
