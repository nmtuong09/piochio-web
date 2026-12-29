// Hai bạn đứng hai bên, mỗi cặp tìm được thì chồng thêm một khối vào tháp của đội.
import { actor, COLORS, confetti, type GameContext, loadModel, shapes } from "@piochio/game-kit";
import { Color } from "three";
import kidGlb from "../../../assets/build/kid.glb?inline";
import { BACKGROUND } from "./art/colors.ts";

const { box, cylinder, place } = shapes;

export async function buildTowerScene({ scene, setView, reducedMotion }: GameContext) {
  const [first, second] = await Promise.all([loadModel(kidGlb), loadModel(kidGlb)]);
  scene.background = new Color(BACKGROUND);
  setView({ position: [0, 3.2, 10.5], target: [0, 1.6, 0], fov: 34, minAspect: 1.5 });
  const kids = [actor(first), actor(second)] as const;
  place(kids[0].object, [-3.2, 0, 0.5], 1.4, 0.5);
  place(kids[1].object, [3.2, 0, 0.5], 1.4, -0.5);
  const towers = [-1.3, 1.3].map((x, team) =>
    Array.from({ length: 6 }, (_, i) =>
      place(box(1.3, 0.45, 1, team === 0 ? COLORS.blue : COLORS.orange, 0.1), [
        x,
        0.25 + i * 0.5,
        0,
      ]),
    ),
  );
  const paper = confetti(5, 8);
  const pads = [COLORS.blue, COLORS.orange].map((color, i) =>
    place(cylinder(0.75, 0.75, 0.08, color, 40), [i === 0 ? -3.2 : 3.2, 0.02, 0.5]),
  );
  scene.add(
    ...towers.flat(),
    kids[0].object,
    kids[1].object,
    ...pads,
    place(cylinder(4.9, 5.1, 0.3, COLORS.wood, 60), [0, -0.18, 0]),
    paper.object,
  );
  let last: [number, number] = [0, 0];
  return {
    scores(next: readonly [number, number]) {
      towers.forEach((tower, team) => {
        for (const [i, block] of tower.entries()) block.visible = i < (next[team] as number);
        if (!reducedMotion && (next[team] as number) > (last[team] as number)) kids[team]?.cheer();
      });
      last = [...next];
    },
    finish() {
      if (!reducedMotion) paper.burst();
    },
    reset() {
      paper.stop();
    },
    update(dt: number) {
      if (reducedMotion) return;
      for (const kid of kids) kid.update(dt);
      paper.update(dt);
    },
  };
}
