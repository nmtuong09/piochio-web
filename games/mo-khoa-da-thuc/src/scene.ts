// Cửa két có ba vòng khóa; mỗi bước đúng thì một đèn sáng xanh, mở đủ thì cửa xoay ra.
import { actor, COLORS, confetti, type GameContext, loadModel, shapes } from "@piochio/game-kit";
import { Color, type Mesh, type MeshStandardMaterial, TorusGeometry } from "three";
import kidGlb from "../../../assets/build/kid.glb?inline";
import { BACKGROUND, STEEL } from "./art/colors.ts";

const { ball, box, cylinder, group, mesh, place } = shapes;

export async function buildVaultScene({ scene, setView, reducedMotion }: GameContext) {
  const kidModel = await loadModel(kidGlb);
  scene.background = new Color(BACKGROUND);
  setView({ position: [0, 3, 9.4], target: [0, 1.9, 0], fov: 36, minAspect: 1.3 });

  const wheels = [-1.05, 0, 1.05].map((x) => {
    const ring = mesh(new TorusGeometry(0.4, 0.09, 12, 32), COLORS.yellow);
    const spoke = box(0.78, 0.1, 0.1, COLORS.yellow);
    return place(group(ring, spoke, box(0.1, 0.78, 0.1, COLORS.yellow)), [x, 1.6, 0.32]);
  });
  const lamps = [-1.05, 0, 1.05].map((x) => place(ball(0.17, COLORS.white), [x, 2.55, 0.3]));
  const door = group(
    place(box(3.6, 3.3, 0.4, STEEL, 0.18), [1.8, 0, 0]),
    ...wheels.map((wheel) => place(wheel, [wheel.position.x + 1.8, wheel.position.y - 1.65, 0.32])),
    ...lamps.map((lamp) => place(lamp, [lamp.position.x + 1.8, lamp.position.y - 1.65, 0.3])),
  );
  const prize = place(ball(0.55, COLORS.yellow), [0, 1.4, -0.7]);
  const child = actor(kidModel);
  place(child.object, [-2.9, 0, 0.6], 1.5, 0.5);
  const paper = confetti(5, 8);
  scene.add(
    place(box(4.2, 3.9, 0.9, COLORS.navy, 0.2), [0, 1.65, -0.75]),
    prize,
    place(door, [-1.8, 1.65, 0]),
    child.object,
    place(cylinder(4.6, 4.8, 0.3, COLORS.wood, 60), [0, -0.45, 0]),
    paper.object,
  );

  let count = 0;
  let swing = 0;
  const light = (lamp: Mesh, on: boolean) =>
    (lamp.material as MeshStandardMaterial).color.set(on ? COLORS.green : COLORS.white);

  return {
    steps(done: number) {
      if (done > count && !reducedMotion) child.cheer();
      count = done;
      for (const [i, lamp] of lamps.entries()) light(lamp, i < done);
      if (reducedMotion) {
        for (const [i, wheel] of wheels.entries()) wheel.rotation.z = i < done ? Math.PI / 4 : 0;
        door.rotation.y = done === 3 ? -1.3 : 0;
      }
    },
    finish() {
      if (reducedMotion) return;
      child.cheer();
      paper.burst();
    },
    reset() {
      paper.stop();
      this.steps(0);
    },
    update(dt: number) {
      if (reducedMotion) return;
      wheels.forEach((wheel, i) => {
        if (i < count)
          wheel.rotation.z += (Math.PI * 1.25 - wheel.rotation.z) * Math.min(1, dt * 5);
        else wheel.rotation.z = 0;
      });
      swing += ((count === 3 ? -1.3 : 0) - swing) * Math.min(1, dt * 2.5);
      door.rotation.y = swing;
      child.update(dt);
      paper.update(dt);
    },
  };
}
