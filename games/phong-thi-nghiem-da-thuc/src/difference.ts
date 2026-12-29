// TN đa thức 1: a² − b² = (a − b)(a + b).
import { type Experiment, num, shapes } from "@piochio/game-kit";
import { Color } from "three";
import { GROUND, INK, PIECE, SKY } from "./art/colors.ts";
import { piece, UNIT } from "./piece.ts";
import { difference } from "./rules.ts";

const { label, place, podium } = shapes;

export const differenceLab: Experiment = {
  slug: "hieu-binh-phuong",
  name: "Hiệu hai bình phương",
  question: "Cắt góc vuông cạnh b khỏi tấm bìa vuông cạnh a. Phần còn lại ghép được hình gì?",
  choices: ["Chữ nhật (a − b) × (a + b)", "Vuông cạnh a − b", "Chữ nhật a × (a − b)"],
  controls: [
    { key: "a", label: "Cạnh a", unit: "dm", min: 3, max: 6, step: 0.5, value: 5 },
    { key: "b", label: "Cạnh b", unit: "dm", min: 1, max: 2.5, step: 0.5, value: 2 },
  ],
  assumptions: "Cắt theo đường thẳng, ghép không chồng và không hở. b nhỏ hơn a.",
  solve({ a = 5, b = 2 }) {
    const { left, width, height } = difference(a, b);
    return {
      answer: 0,
      seconds: 2,
      explain: "Xoay mảnh trên đặt cạnh mảnh dưới thì được chữ nhật dài a + b, rộng a − b.",
      readings: [
        ["a² − b²", `${num(left)} dm²`],
        ["a + b", `${num(width)} dm`],
        ["a − b", `${num(height)} dm`],
        ["(a − b)(a + b)", `${num(width * height)} dm²`],
      ],
    };
  },
  async build(ctx, root) {
    ctx.scene.background = new Color(SKY);
    ctx.setView({ position: [0, 2.6, 9], target: [0, 1.7, 0], fov: 34, minAspect: 1.35 });
    const low = piece(PIECE.big);
    const high = piece(PIECE.side);
    const board = shapes.group(low.object, high.object);
    const tag = (text: string) =>
      label(text, { color: INK, background: shapes.COLORS.white, height: 0.4 });
    const across = tag("a + b");
    const up = tag("a − b");
    root.add(place(podium(5.8, GROUND), [0, -0.05, -0.3]), board, across, up);

    let values = { a: 5, b: 2 };
    let time = -1;
    /** u = 0 là chữ L ban đầu, u = 1 là hình chữ nhật đã ghép. */
    const pose = (u: number) => {
      const { a, b } = values;
      const height = a - b;
      low.put(0, 0, a, height);
      // Mảnh trên rộng a − b, cao b: xoay một phần tư vòng rồi đặt bên phải mảnh dưới.
      const turn = u < 0.5 ? 0 : -Math.PI / 2;
      const spin = (-Math.PI / 2) * u;
      high.put(a * u, height * (1 - u), height, b, turn, Math.sin(Math.PI * u) * 1.2);
      high.object.rotation.z = u === 0 || u === 1 ? turn : spin;
      high.object.scale.set(height * UNIT, b * UNIT, 1);
      board.position.x = (-(a + b * u) / 2) * UNIT;
      across.visible = up.visible = u === 1;
      across.position.set(0, height * UNIT + 0.75, 0.3);
      up.position.set(((a + b) / 2) * UNIT + 0.55, (height / 2) * UNIT + 0.25, 0.3);
    };
    const set = (next: Record<string, number>) => {
      values = { a: next.a as number, b: next.b as number };
    };

    return {
      preview(next) {
        set(next);
        time = -1;
        pose(0);
      },
      start(next) {
        set(next);
        time = 0;
        pose(0);
      },
      finish(next) {
        set(next);
        time = -1;
        pose(1);
      },
      update(dt) {
        if (time < 0) return;
        time += dt;
        pose(Math.min(1, time / 1.8));
      },
    };
  },
};
