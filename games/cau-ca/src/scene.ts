// Dưới nước: bốn con cá mang bốn tiếng, lưỡi câu kéo con được chọn đúng lên.
import {
  COLORS,
  confetti,
  dress,
  type GameContext,
  loadModel,
  type Quiz,
  shapes,
} from "@piochio/game-kit";
import {
  CapsuleGeometry,
  Color,
  Fog,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import fishGlb from "../../../assets/build/fish.glb?inline";
import { FISH, LINE, SAND, STONE, WATER, WEED } from "./art/colors.ts";

const { ball, cylinder, group, label, mesh, place } = shapes;
const SPOTS: [number, number][] = [
  [-2.35, 2.5],
  [2.3, 2.35],
  [-2.2, 0.35],
  [2.35, 0.25],
];

/** Cụm san hô: năm nhánh tròn xòe ra. */
function coral(x: number, z: number, color: string): Mesh {
  const branches = [0, 1, 2, 3, 4].map((i) =>
    new CapsuleGeometry(0.13, 0.5 + (i % 3) * 0.3, 4, 10)
      .rotateZ((2 - i) * 0.2)
      .translate((i - 2) * 0.28, 0.4, (i % 2) * 0.2),
  );
  return mesh(mergeGeometries(branches), color, x, -1.3, z);
}

export async function buildFishScene({ scene, reducedMotion, setView, pickable }: GameContext) {
  const fishModel = await loadModel(fishGlb);
  scene.background = new Color(WATER);
  scene.fog = new Fog(WATER, 12, 26);
  setView({ position: [0, 1.5, 10], target: [0, 1.45, 0], fov: 36, minAspect: 1.4 });

  const sand = mesh(new SphereGeometry(16, 48, 12), SAND, 0, -1.6, -3);
  sand.scale.set(1, 0.015, 0.7);
  sand.castShadow = false;
  const weeds = [-3.9, -3.4, 4.5, 0.4].map((x, i) => {
    const leaves = [0, 1, 2, 3, 4, 5].map((j) =>
      new SphereGeometry(0.2 - j * 0.018, 10, 8).translate(0, j * 0.3, 0),
    );
    return mesh(mergeGeometries(leaves), WEED[i % 2] as string, x, -1.3, -1.5 - i * 0.4);
  });
  const stones = (
    [
      [-2.2, 1.4, 0.3],
      [1.9, 1.7, 0.24],
      [-4.2, 0.8, 0.4],
    ] as const
  ).map(([x, z, r]) => {
    const stone = place(ball(r, STONE), [x, -1.25, z]);
    stone.scale.y = 0.7;
    return stone;
  });
  const bubbles = Array.from({ length: 10 }, (_, i) => {
    const bubble = mesh(new SphereGeometry(0.05 + (i % 4) * 0.035, 10, 8), COLORS.white);
    bubble.position.set(((i * 2.7) % 11) - 5.5, ((i * 1.3) % 6) - 1.2, -1.8 + (i % 4) * 0.5);
    bubble.castShadow = false;
    bubble.material.transparent = true;
    bubble.material.opacity = 0.5;
    return bubble;
  });

  const fish = SPOTS.map(([x, y], i) => {
    const body = dress(fishModel.scene.clone(), { colors: { fish_body: FISH[i] as string } });
    // Cá bên phải quay đầu vào giữa.
    if (i % 2) body.rotation.y = Math.PI;
    const swimmer = place(group(body), [x, y, 0], 0.95);
    swimmer.userData.pick = i;
    scene.add(swimmer);
    return swimmer;
  });
  pickable(fish);

  const hookShape = new TorusGeometry(0.2, 0.045, 8, 20, Math.PI * 1.25)
    .rotateZ(Math.PI * 0.95)
    .translate(-0.2, 0.2, 0);
  const hook = group(place(cylinder(0.022, 0.022, 9, COLORS.white, 6), [0, 4.7, 0]));
  hook.add(mesh(hookShape, LINE));
  const paper = confetti(6, 9);
  scene.add(
    sand,
    coral(-5, -2.2, COLORS.red),
    coral(5, -2.6, COLORS.pink),
    coral(3.9, 0.6, COLORS.orange),
    ...weeds,
    ...stones,
    ...bubbles,
    hook,
    paper.object,
  );

  const tags: Mesh[] = [];
  const write = (words: readonly string[]) => {
    words.forEach((word, i) => {
      const old = tags[i];
      if (old) {
        old.geometry.dispose();
        const material = old.material as MeshBasicMaterial;
        material.map?.dispose();
        material.dispose();
        old.removeFromParent();
      }
      const tag = label(word, { background: COLORS.white, height: 0.72 });
      tag.position.set(0, -0.98, 0.7);
      tags[i] = tag;
      fish[i]?.add(tag);
    });
  };

  /** Con đang được kéo (đúng) hoặc đang giãy (sai), và thời gian đã qua. */
  let caught: number | null = null;
  let shaken: number | null = null;
  let age = 0;
  const rest = () => {
    caught = shaken = null;
    age = 0;
    hook.position.set(0, 3.6, 0.3);
    fish.forEach((item, i) => {
      item.position.set(...(SPOTS[i] as [number, number]), 0);
      item.rotation.set(0, 0, 0);
    });
  };
  rest();

  /** Đặt cá và lưỡi câu theo thời gian `t` (giây). */
  const swim = (t: number) => {
    fish.forEach((item: Group, i) => {
      if (i === caught) return;
      const [x, y] = SPOTS[i] as [number, number];
      item.position.x = x + Math.sin(t * 0.7 + i * 1.7) * 0.2;
      item.position.y = y + Math.sin(t * 1.3 + i) * 0.1;
      item.rotation.z = i === shaken && age < 0.8 ? Math.sin(age * 30) * 0.18 : 0;
    });
    if (caught === null) return;
    const item = fish[caught] as Group;
    const [x, y] = SPOTS[caught] as [number, number];
    // Lưỡi câu thả xuống miệng cá, rồi kéo cả hai lên.
    const mouth = x + (caught % 2 ? -0.75 : 0.75);
    const down = Math.min(1, age / 0.5);
    const up = Math.max(0, Math.min(1, (age - 0.5) / 0.7));
    hook.position.set(mouth * down, 3.6 + (y - 3.6) * down + up * 0.9, 0.5);
    item.position.set(x, y + up * 0.9, 0.3);
    item.rotation.z = up ? Math.sin(age * 14) * 0.07 : 0;
  };

  return {
    write,
    ask: rest,
    answer(quiz: Quiz, right: boolean) {
      age = 0;
      if (right) caught = quiz.picked;
      else shaken = quiz.picked;
      // Không chạy vòng vẽ thì đặt thẳng vào tư thế cuối.
      if (reducedMotion) {
        age = 2;
        swim(1.2);
      }
    },
    finish() {
      rest();
      if (!reducedMotion) paper.burst();
    },
    reset: () => paper.stop(),
    update(dt: number, t: number) {
      age += dt;
      swim(t);
      if (reducedMotion) return;
      bubbles.forEach((bubble, i) => {
        bubble.position.y += dt * (0.7 + (i % 3) * 0.25);
        if (bubble.position.y > 5.4) bubble.position.y = -1.3;
      });
      paper.update(dt);
    },
  };
}
