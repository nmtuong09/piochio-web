// Kiểm model đã nén, file game đã gói và sổ giấy phép: pnpm assets:check
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import {
  HTML_LIMIT,
  MODEL_LIMITS,
  type ModelInfo,
  type ModelKind,
  missingRows,
  modelProblems,
} from "./assets/rules.ts";

await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder });

const srgb = (value: number) =>
  value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;

async function read(path: string): Promise<ModelInfo> {
  const root = (await io.read(path)).getRoot();
  let triangles = 0;
  for (const node of root.listNodes()) {
    for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
      const count =
        primitive.getIndices()?.getCount() ?? primitive.getAttribute("POSITION")?.getCount() ?? 0;
      triangles += count / 3;
    }
  }
  const named = [...root.listNodes(), ...root.listMeshes(), ...root.listMaterials()];
  return {
    bytes: statSync(path).size,
    triangles,
    names: named.map((item) => item.getName()).filter(Boolean),
    animations: root.listAnimations().map((item) => item.getName()),
    colors: root.listMaterials().map((material) => {
      const [r, g, b] = material.getBaseColorFactor();
      return [srgb(r), srgb(g), srgb(b)];
    }),
    textures: root.listTextures().map((texture) => Math.max(...(texture.getSize() ?? [0, 0]))),
  };
}

const problems: string[] = [];
const kinds = JSON.parse(readFileSync("assets/limits.json", "utf8")) as Record<string, ModelKind>;
const list = (folder: string, ending: RegExp) =>
  existsSync(folder) ? readdirSync(folder).filter((file) => ending.test(file)) : [];
const models = list("assets/build", /\.glb$/);

for (const file of models) {
  const kind = kinds[file.replace(/\.glb$/, "")];
  if (!kind || !(kind in MODEL_LIMITS)) {
    problems.push(`${file}: chưa ghi loại trong assets/limits.json`);
    continue;
  }
  const info = await read(`assets/build/${file}`);
  console.log(`${file}: ${info.triangles} tam giác, ${(info.bytes / 1024).toFixed(1)}KB (${kind})`);
  problems.push(...modelProblems(info, kind).map((problem) => `${file}: ${problem}`));
}
for (const name of Object.keys(kinds)) {
  if (!models.includes(`${name}.glb`)) problems.push(`${name}: chưa dựng assets/build/${name}.glb`);
}

for (const game of list("games", /./)) {
  const html = `games/${game}/dist/${game}.html`;
  if (!existsSync(html)) continue;
  const size = statSync(html).size;
  console.log(`${html}: ${(size / 1024).toFixed(0)}KB`);
  if (size > HTML_LIMIT) problems.push(`${html}: quá 2MB`);
}

// Mọi file không phải mã mà game đem theo đều phải có một dòng trong sổ.
const files = [
  ...models.map((file) => `assets/build/${file}`),
  ...list("packages/game-kit/fonts", /\.woff2$/).map((file) => `packages/game-kit/fonts/${file}`),
  ...list("games", /./).flatMap((game) =>
    ["", "audio"].flatMap((sub) =>
      list(`games/${game}/${sub}`, /\.(mp3|ogg|wav|m4a|webp|png|jpe?g)$/).map((file) =>
        ["games", game, sub, file].filter(Boolean).join("/"),
      ),
    ),
  ),
];
problems.push(
  ...missingRows(readFileSync("assets/ASSETS.md", "utf8"), files).map(
    (file) => `${file}: thiếu dòng trong assets/ASSETS.md`,
  ),
);

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("Asset đạt.");
