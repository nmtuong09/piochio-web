// Sạp trái cây: quả đang hỏi đứng trên bục giữa, xung quanh là các rổ quả.
import { COLORS, confetti, type GameContext, loadModel, shapes } from "@piochio/game-kit";
import { Box3, Color, CylinderGeometry, type Object3D, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import apple from "../../../assets/build/apple.glb?inline";
import banana from "../../../assets/build/banana.glb?inline";
import grapes from "../../../assets/build/grapes.glb?inline";
import lemon from "../../../assets/build/lemon.glb?inline";
import orange from "../../../assets/build/orange.glb?inline";
import strawberry from "../../../assets/build/strawberry.glb?inline";
import watermelon from "../../../assets/build/watermelon.glb?inline";
import { BACKGROUND, BASKET } from "./art/colors.ts";

const { box, cylinder, group, mesh, place } = shapes;
const MODELS: Record<string, string> = {
  apple,
  banana,
  orange,
  lemon,
  grapes,
  strawberry,
  watermelon,
};

/** Đưa model về cạnh dài nhất bằng `size`, gốc ở giữa đáy, bọc trong một nhóm. */
function fit(model: Object3D, size: number): Object3D {
  const bounds = new Box3().setFromObject(model);
  const extent = bounds.getSize(new Vector3());
  const middle = bounds.getCenter(new Vector3());
  const scale = size / Math.max(extent.x, extent.y, extent.z);
  const copy = model.clone();
  copy.scale.setScalar(scale);
  copy.position.set(-middle.x * scale, -bounds.min.y * scale, -middle.z * scale);
  return group(copy);
}

/** Mái che kẻ sọc: hai màu, mỗi màu một lưới. */
function awning() {
  return [COLORS.white, COLORS.red].map((color, odd) => {
    const parts = [0, 1, 2, 3, 4, 5, 6, 7, 8]
      .filter((i) => i % 2 === odd)
      .flatMap((i) => {
        const x = -5 + i * 1.25;
        const scallop = new CylinderGeometry(0.62, 0.62, 0.14, 16, 1, false, 0, Math.PI)
          .rotateY(Math.PI / 2)
          .rotateX(Math.PI / 2)
          .translate(x, 4.62, -1.27);
        const roof = new RoundedBoxGeometry(1.25, 0.14, 1.9, 2, 0.05).translate(x, 4.66, -2.2);
        return [scallop.toNonIndexed(), roof.index ? roof.toNonIndexed() : roof];
      });
    const stripes = mesh(mergeGeometries(parts), color);
    stripes.castShadow = false;
    return stripes;
  });
}

export async function buildFruitScene(
  { scene, reducedMotion, setView }: GameContext,
  order: readonly string[],
) {
  const loaded = new Map(
    await Promise.all(
      Object.entries(MODELS).map(async ([name, url]) => [name, await loadModel(url)] as const),
    ),
  );
  const fruit = (name: string, size: number) =>
    fit((loaded.get(name) as { scene: Object3D }).scene, size);
  scene.background = new Color(BACKGROUND);
  setView({ position: [0, 3.2, 10.4], target: [0, 2.05, 0], fov: 34, minAspect: 1.3 });

  const stand = group();
  place(stand, [0, 0.3, 0.9]);
  const paper = confetti(6, 9);
  scene.add(
    place(box(11, 0.4, 5.2, COLORS.wood, 0.1), [0, -0.2, -0.6]),
    ...awning(),
    place(cylinder(0.11, 0.11, 4.9, COLORS.white, 10), [-5.2, 2.3, -1.4]),
    place(cylinder(0.11, 0.11, 4.9, COLORS.white, 10), [5.2, 2.3, -1.4]),
    place(cylinder(1.35, 1.5, 0.3, COLORS.white, 48), [0, 0.15, 0.9]),
    stand,
    paper.object,
  );
  // Hai rổ quả hai bên; bỏ bóng cho đỡ lượt vẽ.
  (
    [
      [-3.4, ["orange", "lemon", "strawberry"]],
      [3.4, ["apple", "grapes", "watermelon"]],
    ] as const
  ).forEach(([x, names]) => {
    scene.add(place(box(2.5, 0.6, 1.3, BASKET, 0.06), [x, 0.3, -1.5]));
    names.forEach((name, i) => {
      const item = place(fruit(name, 0.85), [x - 0.8 + i * 0.8, 0.6, -1.45]);
      item.traverse((child) => {
        child.castShadow = false;
      });
      scene.add(item);
    });
  });

  let spin = 0;
  return {
    show(index: number) {
      stand.clear();
      stand.add(fruit(order[index] as string, 2.5));
      spin = 0;
    },
    cheer() {
      if (!reducedMotion) spin = 1;
    },
    finish() {
      if (!reducedMotion) paper.burst();
    },
    reset: () => paper.stop(),
    update(dt: number, t: number) {
      spin = Math.max(0, spin - dt * 0.8);
      stand.rotation.y = spin ? spin * Math.PI * 4 : Math.sin(t * 0.8) * 0.4;
      stand.position.y = 0.3 + Math.abs(Math.sin(spin * 9)) * 0.4;
      if (!reducedMotion) paper.update(dt);
    },
  };
}
