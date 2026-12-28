// Vòng quay 12 ô có kim chỉ, Bạn Vở đứng cạnh.
import { actor, COLORS, confetti, type GameContext, loadModel, shapes } from "@piochio/game-kit";
import {
  Color,
  ConeGeometry,
  ExtrudeGeometry,
  type Mesh,
  type MeshBasicMaterial,
  Shape,
  SphereGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import notebookGlb from "../../../assets/build/notebook.glb?inline";
import { BACKGROUND, PODIUM } from "./art/colors.ts";
import { SEGMENTS } from "./rules.ts";

const { box, cloud, cylinder, group, label, mesh, place, podium } = shapes;
const WEDGE = [COLORS.red, COLORS.yellow, COLORS.green, COLORS.sky, COLORS.orange, COLORS.blue];
const STEP = (Math.PI * 2) / SEGMENTS;
export const SPIN_SECONDS = 3.2;

export async function buildWheelScene({ scene, setView, pickable, reducedMotion }: GameContext) {
  const notebookModel = await loadModel(notebookGlb);
  scene.background = new Color(BACKGROUND);
  setView({ position: [0, 2.9, 11], target: [0, 2.55, 0], fov: 34, minAspect: 1.25 });

  const wheel = place(group(), [0.9, 2.55, 0]);
  const back = cylinder(2.35, 2.35, 0.34, COLORS.white, 64);
  back.rotation.x = Math.PI / 2;
  back.position.z = -0.08;
  wheel.add(back);
  // Các ô cùng màu gộp chung một lưới cho đỡ lượt vẽ.
  WEDGE.forEach((color, c) => {
    const parts = [c, c + WEDGE.length].map((i) => {
      // Ô số i nằm quanh góc i * STEP, tính từ đỉnh theo chiều kim đồng hồ.
      const from = Math.PI / 2 - STEP * (i + 0.5);
      const shape = new Shape();
      shape.moveTo(0, 0);
      shape.absarc(0, 0, 2.12, from, from + STEP, false);
      shape.lineTo(0, 0);
      return new ExtrudeGeometry(shape, {
        depth: 0.14,
        bevelSize: 0.012,
        bevelThickness: 0.03,
      });
    });
    const wedge = mesh(mergeGeometries(parts), color, 0, 0, 0.06);
    wedge.castShadow = false;
    wheel.add(wedge);
  });
  const studs = Array.from({ length: SEGMENTS }, (_, i) => {
    const a = STEP * (i + 0.5);
    return new SphereGeometry(0.085, 10, 8).translate(Math.sin(a) * 2.22, Math.cos(a) * 2.22, 0.14);
  });
  wheel.add(mesh(mergeGeometries(studs), COLORS.yellow));
  const hub = cylinder(0.34, 0.34, 0.34, COLORS.navy, 36);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = 0.2;
  wheel.add(hub, mesh(new SphereGeometry(0.17, 20, 14), COLORS.yellow, 0, 0, 0.36));
  wheel.userData.pick = 0;
  pickable([wheel]);

  const pointer = mesh(new ConeGeometry(0.26, 0.62, 24), COLORS.navy, 0.9, 4.92, 0.32);
  pointer.rotation.x = Math.PI;
  const notebook = actor(notebookModel);
  place(notebook.object, [-2.55, 0, 0.7], 1.25, 0.28);
  const paper = confetti(6, 9);
  scene.add(
    wheel,
    pointer,
    place(box(0.36, 2.7, 0.3, COLORS.wood), [0.9, 1, -0.5]),
    place(box(2.3, 0.3, 1.2, COLORS.wood), [0.9, 0.13, -0.4]),
    place(podium(5.6, PODIUM), [0, 0, -0.5]),
    notebook.object,
    place(cloud(), [-3.6, 5.1, -6]),
    place(cloud(), [4.6, 5.4, -7], 1.3),
    paper.object,
  );

  let labels: Mesh[] = [];
  const write = (numbers: readonly number[]) => {
    for (const old of labels) {
      wheel.remove(old);
      old.geometry.dispose();
      const material = old.material as MeshBasicMaterial;
      material.map?.dispose();
      material.dispose();
    }
    labels = numbers.map((n, i) => {
      const light = i % WEDGE.length === 1;
      const text = label(String(n), { color: light ? COLORS.navy : COLORS.white, height: 0.62 });
      const a = STEP * i;
      text.position.set(Math.sin(a) * 1.55, Math.cos(a) * 1.55, 0.255);
      text.rotation.z = -a;
      wheel.add(text);
      return text;
    });
  };

  let turning: { from: number; to: number; age: number } | null = null;
  return {
    write,
    /** Quay để ô `slot` dừng dưới kim. */
    spin(slot: number) {
      const to = slot * STEP;
      if (reducedMotion) {
        wheel.rotation.z = to;
        return;
      }
      paper.stop();
      const from = wheel.rotation.z % (Math.PI * 2);
      turning = { from, to: to + Math.PI * 2 * 5, age: 0 };
    },
    done() {
      if (turning) wheel.rotation.z = turning.to;
      turning = null;
      if (reducedMotion) return;
      notebook.cheer();
      paper.burst();
    },
    update(dt: number) {
      if (turning) {
        turning.age += dt;
        const u = Math.min(1, turning.age / SPIN_SECONDS);
        const eased = 1 - (1 - u) ** 3.4;
        wheel.rotation.z = turning.from + (turning.to - turning.from) * eased;
      }
      if (reducedMotion) return;
      notebook.update(dt);
      paper.update(dt);
    },
  };
}

export type WheelScene = Awaited<ReturnType<typeof buildWheelScene>>;
