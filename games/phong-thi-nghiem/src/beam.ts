// TN-02: người đứng trên tấm ván đặt trên hai gối.
import { actor, type Experiment, loadModel, num, shapes } from "@piochio/game-kit";
import { Color, ConeGeometry } from "three";
import kidGlb from "../../../assets/build/kid.glb?inline";
import { BOARD, FORCE, GROUND, INK, SKY } from "./art/colors.ts";
import { beam } from "./rules.ts";

const { arrow, box, label, mesh, place, podium } = shapes;
const LENGTH = 4;
/** Một mét trên ván bằng bấy nhiêu đơn vị cảnh. */
const METER = 1.45;
const HALF = (LENGTH * METER) / 2;
const TOP = 1.45;

export const beamLab: Experiment = {
  slug: "tam-van",
  name: "Tấm ván trên hai gối",
  question: "Đứng lệch một bên thì gối nào đỡ nặng hơn?",
  choices: ["Gối trái", "Gối phải", "Bằng nhau"],
  controls: [
    { key: "x", label: "Đứng cách gối trái", unit: "m", min: 0, max: 4, step: 0.25, value: 1 },
    { key: "person", label: "Người nặng", unit: "N", min: 200, max: 800, step: 50, value: 500 },
    { key: "board", label: "Ván nặng", unit: "N", min: 50, max: 200, step: 10, value: 100 },
  ],
  assumptions: "Ván đều, dài 4 m, hai gối ở hai đầu. Ván và người đứng yên.",
  solve({ x = 1, person = 500, board = 100 }) {
    const { left, right } = beam(person, board, x, LENGTH);
    return {
      answer: Math.abs(left - right) < 1e-9 ? 2 : left > right ? 0 : 1,
      seconds: 2,
      explain:
        Math.abs(left - right) < 1e-9
          ? "Người đứng chính giữa nên hai gối đỡ bằng nhau."
          : "Gối ở gần người đứng đỡ nhiều hơn.",
      readings: [
        ["Gối trái đỡ", `${num(left, 1)} N`],
        ["Gối phải đỡ", `${num(right, 1)} N`],
        ["Tổng hai gối", `${num(left + right, 1)} N`],
        ["Người và ván nặng", `${num(person + board, 1)} N`],
      ],
    };
  },
  async build(ctx, root) {
    const model = await loadModel(kidGlb);
    ctx.scene.background = new Color(SKY.beam);
    ctx.setView({ position: [0, 3, 11.5], target: [0, 1.85, 0], fov: 34, minAspect: 1.35 });

    const support = (x: number) => {
      const cone = mesh(new ConeGeometry(0.6, TOP - 0.24, 4), FORCE.normal, x, (TOP - 0.24) / 2, 0);
      cone.rotation.y = Math.PI / 4;
      return cone;
    };
    const kid = actor(model);
    const marks = [0, 1, 2, 3, 4].map((m) =>
      place(label(`${m} m`, { color: INK, background: shapes.COLORS.white, height: 0.34 }), [
        -HALF + m * METER,
        TOP - 0.55,
        0.95,
      ]),
    );
    const left = arrow(FORCE.normal);
    const right = arrow(FORCE.normal);
    const person = arrow(FORCE.weight);
    const own = arrow(FORCE.friction);
    root.add(
      place(podium(5.8, GROUND.beam), [0, 0, -0.3]),
      place(box(LENGTH * METER + 0.5, 0.22, 1.3, BOARD), [0, TOP - 0.11, 0]),
      support(-HALF),
      support(HALF),
      kid.object,
      ...marks,
      left.object,
      right.object,
      person.object,
      own.object,
    );

    let from = 0;
    let to = 0;
    let time = -1;
    const stand = (x: number) => place(kid.object, [x, TOP, 0], 1.3);
    const at = (values: Record<string, number>) => -HALF + (values.x as number) * METER;
    const forces = (values: Record<string, number>, shown: boolean) => {
      const load = beam(
        values.person as number,
        values.board as number,
        values.x as number,
        LENGTH,
      );
      // Mũi tên dài đúng tỉ lệ số đo: 1000 N bằng 2,2 đơn vị.
      const k = 2.2 / 1000;
      const x = at(values);
      left.set([-HALF - 0.55, TOP, 0.4], [0, load.left * k, 0], `${num(load.left, 1)} N`);
      right.set([HALF + 0.55, TOP, 0.4], [0, load.right * k, 0], `${num(load.right, 1)} N`);
      person.set(
        [x + 0.95, TOP + 2.2, 0.5],
        [0, -(values.person as number) * k, 0],
        `Người ${num(values.person as number)} N`,
        [0.9, 0.55, 0],
      );
      own.set(
        [0, TOP - 0.2, 0.9],
        [0, -(values.board as number) * k, 0],
        `Ván ${num(values.board as number)} N`,
        [0, -0.3, 0],
      );
      for (const force of [left, right, person, own]) force.object.visible &&= shown;
    };

    return {
      preview(values) {
        time = -1;
        to = at(values);
        stand(to);
        forces(values, false);
      },
      start(values) {
        // Đi từ giữa ván tới chỗ đã chọn.
        from = 0;
        to = at(values);
        time = 0;
        stand(from);
        forces(values, false);
      },
      finish(values) {
        time = -1;
        stand(at(values));
        forces(values, true);
      },
      update(dt) {
        kid.update(dt);
        if (time < 0) return;
        time += dt;
        const u = Math.min(1, time / 1.8);
        stand(from + (to - from) * u);
      },
    };
  },
};
