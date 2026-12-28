// Ba khối có mặt cười trên bục, Bạn Vở đứng phía sau.
import { actor, COLORS, confetti, type GameContext, loadModel, shapes } from "@piochio/game-kit";
import { Color, type Group } from "three";
import notebookGlb from "../../../assets/build/notebook.glb?inline";
import { BACKGROUND } from "./art/colors.ts";

const { ball, box, cloud, cylinder, face, flag, group, place, podium, tree } = shapes;

export async function buildShapeScene({ scene, reducedMotion, setView, pickable }: GameContext) {
  const notebookModel = await loadModel(notebookGlb);
  scene.background = new Color(BACKGROUND);
  setView({ position: [0, 3.1, 10], target: [0, 1.6, 0], fov: 34 });

  const solid = (shape: ReturnType<typeof box>, x: number, z: number, eyes: [number, number]) => {
    const smile = face(1.15);
    smile.position.set(0, eyes[0] + 0.08, eyes[1]);
    const result = place(group(shape, smile), [x, 0, z]);
    return result;
  };
  const cube = place(box(1.6, 1.6, 1.6, COLORS.red, 0.18), [0, 0.82, 0]);
  const sphere = place(ball(0.98, COLORS.sky), [0, 0.98, 0]);
  const tube = place(cylinder(0.78, 0.78, 1.75, COLORS.yellow, 48), [0, 0.9, 0]);
  const solids: Group[] = [
    solid(cube, -2.55, 0, [0.84, 0.86]),
    solid(sphere, 0, 0.35, [1.02, 0.97]),
    solid(tube, 2.55, 0, [0.95, 0.79]),
  ];
  solids.forEach((item, i) => {
    item.userData.pick = i;
    scene.add(item);
  });
  pickable(solids);

  scene.add(
    place(podium(5.4, COLORS.green), [0, 0, -0.3]),
    place(tree(), [-4.5, 0, -2.2]),
    place(tree(), [4.6, 0, -2.3], 1.15),
    place(cloud(), [-3.2, 3.9, -6]),
    place(cloud(), [3.2, 4.1, -7], 1.2),
    place(flag(COLORS.red), [-1.7, 0, -2.6], 0.8),
    place(flag(COLORS.sky), [1.8, 0, -2.6], 0.8),
  );
  const notebook = actor(notebookModel);
  // Đứng phía trước, ở khoảng hở giữa khối cầu và khối trụ, không che mặt khối nào.
  place(notebook.object, [1.32, 0, 1.7], 0.95, -0.25);
  scene.add(notebook.object);
  const paper = confetti(5, 9);
  scene.add(paper.object);

  /** Thời gian còn lại của cử động từng khối: dương là nhảy (đúng), âm là lắc (sai). */
  const moving = [0, 0, 0];

  return {
    right(index: number) {
      if (reducedMotion) return;
      moving[index] = 1;
      notebook.cheer();
    },
    wrong(index: number) {
      if (!reducedMotion) moving[index] = -1;
    },
    finish() {
      if (reducedMotion) return;
      notebook.cheer();
      paper.burst();
    },
    reset() {
      paper.stop();
    },
    update(dt: number, t: number) {
      solids.forEach((item, i) => {
        const left = moving[i] as number;
        if (left > 0) {
          moving[i] = Math.max(0, left - dt * 0.85);
          const jump = ((1 - (moving[i] as number)) * 3) % 1;
          item.position.y = Math.sin(jump * Math.PI) * 0.9;
          item.rotation.y = (1 - (moving[i] as number)) * Math.PI * 2;
        } else if (left < 0) {
          moving[i] = Math.min(0, left + dt * 1.8);
          item.rotation.z = Math.sin((moving[i] as number) * 22) * 0.12;
        } else {
          item.position.y = 0;
          item.rotation.set(0, Math.sin(t * 0.9 + i) * 0.16, 0);
        }
      });
      if (reducedMotion) return;
      notebook.update(dt);
      paper.update(dt);
    },
  };
}

export type ShapeScene = Awaited<ReturnType<typeof buildShapeScene>>;
