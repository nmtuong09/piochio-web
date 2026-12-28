// TN-03: thả bóng cạnh thước đo, vệt chấm ghi lại đường đi.
import { type Experiment, num, shapes } from "@piochio/game-kit";
import { Color, InstancedMesh, Matrix4, MeshBasicMaterial, SphereGeometry } from "three";
import { BALL, FORCE, GROUND, INK, RULER, SKY } from "./art/colors.ts";
import { bounceAt, bounceSeconds, drop } from "./rules.ts";

const { arrow, ball, box, label, place, podium } = shapes;
/** Một mét bằng bấy nhiêu đơn vị cảnh. */
const METER = 1.1;
const RADIUS = 0.32;
/** Bóng trôi ngang cho thấy rõ từng lần nảy. */
const START = -2.6;

export const dropLab: Experiment = {
  slug: "tha-roi",
  name: "Thả rơi và nảy",
  question: "Lần nảy sau có cao bằng lần trước không?",
  choices: ["Cao bằng lần trước", "Thấp hơn", "Cao hơn"],
  controls: [
    { key: "h", label: "Độ cao thả", unit: "m", min: 0.5, max: 4, step: 0.25, value: 2 },
    { key: "e", label: "Độ nảy", unit: "", min: 0, max: 1, step: 0.05, value: 0.8 },
  ],
  assumptions:
    "Bỏ qua sức cản không khí. Lấy g = 9,8 m/s². Độ nảy e giữ nguyên ở mọi lần chạm đất. Xem 3 lần nảy.",
  solve({ h = 2, e = 0.8 }) {
    const it = drop(h, e);
    return {
      answer: e >= 1 ? 0 : 1,
      seconds: bounceSeconds(h, e),
      explain:
        e >= 1
          ? "Độ nảy bằng 1: không mất năng lượng, bóng lên lại đúng độ cao cũ."
          : "Mỗi lần chạm đất bóng mất một phần năng lượng, lần sau cao bằng e² lần trước.",
      readings: [
        ["Thời gian rơi", `${num(it.time)} s`],
        ["Vận tốc chạm đất", `${num(it.speed)} m/s`],
        ["Nảy lần 1 cao", `${num(it.next)} m`],
        ["Nảy lần 2 cao", `${num(it.next * e * e)} m`],
      ],
    };
  },
  async build(ctx, root) {
    ctx.scene.background = new Color(SKY.drop);
    ctx.setView({ position: [0, 3, 12], target: [0, 2.35, 0], fov: 34, minAspect: 1.25 });

    const sphere = ball(RADIUS, BALL);
    const ruler = place(box(0.3, 4 * METER + 0.2, 0.14, RULER, 0.03), [-3.4, 2 * METER, 0]);
    const marks = [0, 1, 2, 3, 4].map((m) =>
      place(label(`${m} m`, { color: INK, height: 0.36 }), [-4, Math.max(0.25, m * METER), 0.2]),
    );
    const dots = new InstancedMesh(
      new SphereGeometry(0.05, 8, 6),
      new MeshBasicMaterial({ color: INK }),
      160,
    );
    dots.count = 0;
    dots.frustumCulled = false;
    const gravity = arrow(FORCE.weight);
    root.add(
      place(podium(5.8, GROUND.drop), [0, 0, -0.3]),
      ruler,
      ...marks,
      sphere,
      dots,
      gravity.object,
    );

    let time = -1;
    let dropped = 0;
    let h = 2;
    let e = 0.8;
    let length = 1;
    const matrix = new Matrix4();
    const where = (t: number): [number, number, number] => {
      const x = START + Math.min(1, t / length) * 5.4;
      return [x, bounceAt(h, e, t).height * METER + RADIUS, 0.3];
    };
    const trail = (until: number) => {
      // Chấm cách đều theo thời gian: chấm thưa là bóng đang đi nhanh.
      const step = Math.max(0.05, length / 150);
      while (dropped * step <= until && dropped < 160) {
        dots.setMatrixAt(dropped, matrix.makeTranslation(...where(dropped * step)));
        dropped++;
      }
      dots.count = dropped;
      dots.instanceMatrix.needsUpdate = true;
    };
    const set = (values: Record<string, number>) => {
      h = values.h as number;
      e = values.e as number;
      length = bounceSeconds(h, e);
      dropped = 0;
      dots.count = 0;
    };
    const force = (shown: boolean) => {
      const at = sphere.position;
      gravity.set([at.x, at.y, 0.6], [0, -0.9, 0], "Trọng lực", [0.8, 0.3, 0]);
      gravity.object.visible = shown;
    };

    return {
      preview(values) {
        time = -1;
        set(values);
        sphere.position.set(...where(0));
        force(true);
      },
      start(values) {
        set(values);
        time = 0;
        force(false);
      },
      finish(values) {
        time = -1;
        set(values);
        trail(length);
        // Để bóng ở đỉnh lần nảy đầu, chỗ cần so với độ cao thả.
        const first = drop(h, e).time;
        sphere.position.set(...where(first + drop(h * e * e, e).time));
        force(true);
      },
      update(dt) {
        if (time < 0) return;
        time = Math.min(length, time + dt);
        sphere.position.set(...where(time));
        trail(time);
      },
    };
  },
};
