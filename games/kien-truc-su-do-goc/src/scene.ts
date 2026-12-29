// Công trường: một tia nằm trên đất, một tia quay quanh đỉnh; thước đo góc 180° ở phía sau.
import { actor, COLORS, confetti, type GameContext, loadModel, shapes } from "@piochio/game-kit";
import { CircleGeometry, Color, RingGeometry } from "three";
import kidGlb from "../../../assets/build/kid.glb?inline";
import { BACKGROUND, LABEL } from "./art/colors.ts";

const { ball, box, cylinder, group, label, mesh, place } = shapes;

export async function buildSiteScene({ scene, setView, reducedMotion }: GameContext) {
  const kidModel = await loadModel(kidGlb);
  scene.background = new Color(BACKGROUND);
  setView({ position: [0, 3.2, 9.4], target: [0, 1.5, 0], fov: 36, minAspect: 1.4 });

  const ticks = [];
  for (let degrees = 0; degrees <= 180; degrees += 30) {
    const radians = (degrees * Math.PI) / 180;
    const mark = label(`${degrees}°`, { color: LABEL, height: 0.3 });
    mark.position.set(Math.cos(radians) * 3, Math.sin(radians) * 3, 0.05);
    ticks.push(
      mark,
      place(ball(0.06, COLORS.navy), [Math.cos(radians) * 2.55, Math.sin(radians) * 2.55, 0]),
    );
  }
  const dial = group(
    mesh(new CircleGeometry(2.6, 48, 0, Math.PI), COLORS.white),
    place(mesh(new RingGeometry(2.5, 2.6, 48, 1, 0, Math.PI), COLORS.sky), [0, 0, 0.01]),
    ...ticks,
  );
  const ground = place(box(2.5, 0.2, 0.4, COLORS.wood, 0.06), [1.25, 0, 0]);
  const arm = group(
    place(box(2.5, 0.2, 0.4, COLORS.red, 0.06), [1.25, 0, 0]),
    place(ball(0.22, COLORS.yellow), [2.5, 0, 0]),
  );
  const child = actor(kidModel);
  place(child.object, [-3.35, -0.1, 1.5], 1.15, 0.55);
  const paper = confetti(5, 8);
  scene.add(
    place(dial, [0, 0.35, -0.35]),
    place(ground, [1.25, 0.35, 0]),
    place(arm, [0, 0.35, 0.12]),
    place(ball(0.24, COLORS.navy), [0, 0.35, 0.3]),
    child.object,
    place(cylinder(4.8, 5, 0.3, COLORS.green, 60), [0, -0.25, 0]),
    paper.object,
  );

  let target = 0;
  return {
    angle(degrees: number) {
      target = (degrees * Math.PI) / 180;
      if (reducedMotion) arm.rotation.z = target;
    },
    built() {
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
      arm.rotation.z += (target - arm.rotation.z) * Math.min(1, dt * 10);
      child.update(dt);
      paper.update(dt);
    },
  };
}
