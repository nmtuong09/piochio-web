// Đầu bếp sau bàn, bánh tròn cắt đều; chỉ còn lại đúng số phần của câu đang hỏi.
import { actor, COLORS, confetti, type GameContext, loadModel, shapes } from "@piochio/game-kit";
import {
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  type Group,
  Shape,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import kidGlb from "../../../assets/build/kid.glb?inline";
import { BACKGROUND, CRUST, SPONGE } from "./art/colors.ts";

const { ball, cylinder, group, mesh, place } = shapes;
const RADIUS = 2;

/** Các phần còn lại của bánh cắt `parts` phần, gộp theo màu. */
function cakeOf(parts: number, left: number): Group {
  const angle = (Math.PI * 2) / parts;
  const toppings = parts < 4 ? 5 : parts < 6 ? 3 : 2;
  const sponge = [];
  const crust = [];
  const berries = [];
  const leaves = [];
  for (let i = 0; i < left; i++) {
    // Bắt đầu từ phía sau, đi theo chiều kim đồng hồ: chỗ đã ăn quay về phía người xem.
    const start = Math.PI / 2 + i * angle;
    const shape = new Shape();
    shape.moveTo(0, 0);
    shape.absarc(0, 0, RADIUS, start, start + angle, false);
    shape.lineTo(0, 0);
    // Đẩy từng phần ra một chút cho thấy đường cắt.
    const mid = start + angle / 2;
    const [dx, dy] = [Math.cos(mid) * 0.05, Math.sin(mid) * 0.05];
    sponge.push(
      new ExtrudeGeometry(shape, {
        depth: 0.16,
        bevelSize: 0.02,
        bevelThickness: 0.03,
        curveSegments: 16,
      }).translate(dx, dy, 0),
    );
    crust.push(
      new TorusGeometry(RADIUS, 0.15, 10, 24, angle - 0.02)
        .rotateZ(start + 0.01)
        .translate(dx, dy, 0.12),
    );
    for (let j = 0; j < toppings; j++) {
      const a = start + (angle * (j + 0.5)) / toppings;
      const r = j % 2 ? 1.45 : 0.98;
      berries.push(
        new CylinderGeometry(0.23, 0.23, 0.09, 16)
          .rotateX(Math.PI / 2)
          .translate(Math.cos(a) * r + dx, Math.sin(a) * r + dy, 0.2),
      );
      leaves.push(
        new SphereGeometry(0.09, 8, 6).translate(
          Math.cos(a + 0.16) * (r - 0.42) + dx,
          Math.sin(a + 0.16) * (r - 0.42) + dy,
          0.2,
        ),
      );
    }
  }
  const result = group(
    mesh(mergeGeometries(sponge), SPONGE),
    mesh(mergeGeometries(crust), CRUST),
    mesh(mergeGeometries(berries), COLORS.red),
    mesh(mergeGeometries(leaves), COLORS.green),
  );
  result.rotation.x = -Math.PI / 2;
  return result;
}

function chefHat(): Group {
  return group(
    place(cylinder(0.17, 0.16, 0.16, COLORS.white, 20), [0, 0, 0]),
    place(ball(0.14, COLORS.white), [0, 0.15, 0]),
    place(ball(0.11, COLORS.white), [-0.12, 0.13, 0]),
    place(ball(0.11, COLORS.white), [0.12, 0.13, 0]),
  );
}

export async function buildCakeScene(
  { scene, setView, reducedMotion }: GameContext,
  cakes: number[][],
) {
  const kidModel = await loadModel(kidGlb);
  scene.background = new Color(BACKGROUND);
  setView({ position: [0, 5.4, 8.3], target: [0, 1.15, -0.4], fov: 36, minAspect: 1.3 });

  const chef = actor(kidModel, {
    colors: { kid_shirt: COLORS.white },
    hide: ["kid_pigtails"],
  });
  place(chef.object, [0, -0.1, -2.7], 2.1);
  const hat = chefHat();
  hat.position.set(0, 0.6, 0);
  chef.object.getObjectByName("head")?.add(hat);

  const cake = place(group(), [0, 0.24, 0.35]);
  const paper = confetti(6, 9);
  scene.add(
    chef.object,
    place(cylinder(4.3, 4.1, 0.35, COLORS.wood, 60), [0, -0.18, 0]),
    place(cylinder(2.55, 2.2, 0.2, COLORS.white, 60), [0, 0.12, 0.35]),
    cake,
    paper.object,
  );

  let jump = 0;
  return {
    show(index: number) {
      const [parts = 1, left = 1] = cakes[index] ?? [];
      for (const old of [...cake.children]) {
        cake.remove(old);
        old.traverse((child) => (child as ReturnType<typeof ball>).geometry?.dispose());
      }
      cake.add(cakeOf(parts, left));
      jump = 0;
    },
    cheer() {
      if (reducedMotion) return;
      jump = 1;
      chef.cheer();
    },
    finish() {
      if (reducedMotion) return;
      chef.cheer();
      paper.burst();
    },
    reset: () => paper.stop(),
    update(dt: number) {
      jump = Math.max(0, jump - dt * 0.9);
      cake.position.y = 0.24 + Math.abs(Math.sin(jump * Math.PI * 3)) * 0.35;
      if (reducedMotion) return;
      chef.update(dt);
      paper.update(dt);
    },
  };
}
