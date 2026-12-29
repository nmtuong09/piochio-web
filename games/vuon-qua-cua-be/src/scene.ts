// Cây táo và chiếc giỏ: chạm quả trên cây thì quả bay vào giỏ, chạm trong giỏ thì về cây.
import { actor, COLORS, confetti, type GameContext, loadModel, shapes } from "@piochio/game-kit";
import { Color, type Group, Vector3 } from "three";
import kidGlb from "../../../assets/build/kid.glb?inline";
import { BACKGROUND } from "./art/colors.ts";

const { ball, box, cylinder, group, place } = shapes;

/** Chỗ quả trên tán cây. */
const ON_TREE: [number, number, number][] = [
  [-2.6, 2.3, 0.9],
  [-1.9, 2.0, 1.1],
  [-1.2, 2.4, 0.9],
  [-2.9, 3.0, 0.8],
  [-2.1, 2.8, 1.2],
  [-1.3, 3.1, 1.1],
  [-0.7, 2.9, 0.8],
  [-2.4, 3.6, 0.7],
  [-1.7, 3.5, 1.0],
  [-1.0, 3.7, 0.6],
];

export async function buildOrchardScene({ scene, setView, pickable, reducedMotion }: GameContext) {
  const kidModel = await loadModel(kidGlb);
  scene.background = new Color(BACKGROUND);
  setView({ position: [0, 3, 10], target: [0, 1.8, 0], fov: 36, minAspect: 1.4 });

  const apples: Group[] = ON_TREE.map((spot, i) => {
    const apple = group(
      ball(0.3, COLORS.red),
      place(box(0.06, 0.18, 0.06, COLORS.wood), [0, 0.34, 0]),
    );
    apple.userData.pick = i;
    return place(apple, spot);
  });
  const child = actor(kidModel);
  place(child.object, [3.4, 0, 0.4], 1.5, -0.5);
  const paper = confetti(5, 8);
  scene.add(
    place(cylinder(0.3, 0.45, 2.2, COLORS.wood), [-1.8, 1, 0]),
    place(ball(1.5, COLORS.green), [-1.8, 2.9, -0.3]),
    place(ball(1.0, COLORS.green), [-2.8, 2.5, -0.2]),
    place(ball(1.0, COLORS.green), [-0.8, 2.6, -0.2]),
    place(box(2.9, 0.9, 1.6, COLORS.wood, 0.2), [1.4, 0.3, 0.5]),
    ...apples,
    child.object,
    place(cylinder(4.8, 5, 0.3, COLORS.green, 60), [0, -0.3, 0]),
    paper.object,
  );
  pickable(apples);

  const targets = apples.map((apple) => apple.position.clone());
  return {
    basket(picked: readonly number[]) {
      targets.forEach((target, i) => {
        const at = picked.indexOf(i);
        if (at < 0) target.set(...(ON_TREE[i] as [number, number, number]));
        else target.copy(new Vector3(0.4 + (at % 5) * 0.5, 0.9 + Math.floor(at / 5) * 0.45, 1));
        if (reducedMotion) apples[i]?.position.copy(target);
      });
    },
    cheer() {
      if (!reducedMotion) child.cheer();
    },
    finish() {
      if (reducedMotion) return;
      child.cheer();
      paper.burst();
    },
    reset() {
      paper.stop();
    },
    update(dt: number) {
      if (reducedMotion) return;
      for (const [i, apple] of apples.entries()) {
        apple.position.lerp(targets[i] as Vector3, Math.min(1, dt * 8));
      }
      child.update(dt);
      paper.update(dt);
    },
  };
}
