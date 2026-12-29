// Hai bạn kéo một sợi dây; lá cờ giữa dây dịch về phía đội đang thắng.
import { actor, COLORS, confetti, type GameContext, loadModel, shapes } from "@piochio/game-kit";
import { Color } from "three";
import kidGlb from "../../../assets/build/kid.glb?inline";
import { BACKGROUND } from "./art/colors.ts";

const { box, cylinder, group, place } = shapes;
const STEP = 0.22;

export async function buildRopeScene({ scene, setView, reducedMotion }: GameContext) {
  const [first, second] = await Promise.all([loadModel(kidGlb), loadModel(kidGlb)]);
  scene.background = new Color(BACKGROUND);
  setView({ position: [0, 3, 10.5], target: [0, 1.3, 0], fov: 34, minAspect: 1.5 });
  const left = actor(first);
  const right = actor(second, { colors: {} });
  place(left.object, [-3, 0, 0], 1.5, 1.1);
  place(right.object, [3, 0, 0], 1.5, -1.1);
  const rope = group(
    place(box(5.6, 0.12, 0.12, COLORS.wood), [0, 0, 0]),
    place(box(0.14, 0.8, 0.14, COLORS.navy), [0, 0.35, 0]),
    place(box(0.6, 0.4, 0.06, COLORS.red), [0.32, 0.55, 0]),
  );
  const paper = confetti(5, 8);
  // Bệ màu trùng màu đội: đội 1 xanh, đội 2 cam.
  const pads = [COLORS.blue, COLORS.orange].map((color, i) =>
    place(cylinder(0.75, 0.75, 0.08, color, 40), [i === 0 ? -3 : 3, 0.02, 0]),
  );
  scene.add(
    place(rope, [0, 1.05, 0.35]),
    left.object,
    right.object,
    ...pads,
    place(box(0.12, 0.05, 2, COLORS.white), [0, 0.02, 0]),
    place(cylinder(4.9, 5.1, 0.3, COLORS.green, 60), [0, -0.18, 0]),
    paper.object,
  );

  let target = 0;
  const move = (x: number) => {
    rope.position.x = x;
    left.object.position.x = -3 + x;
    pads[0]?.position.setX(-3 + x);
    pads[1]?.position.setX(3 + x);
    right.object.position.x = 3 + x;
  };
  return {
    pull(steps: number) {
      target = steps * STEP;
      if (reducedMotion) move(target);
    },
    finish(winner: 0 | 1 | null) {
      if (reducedMotion || winner === null) return;
      (winner === 0 ? left : right).cheer();
      paper.burst();
    },
    reset() {
      paper.stop();
    },
    update(dt: number) {
      if (reducedMotion) return;
      move(rope.position.x + (target - rope.position.x) * Math.min(1, dt * 6));
      left.update(dt);
      right.update(dt);
      paper.update(dt);
    },
  };
}
