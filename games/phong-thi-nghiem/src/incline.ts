// TN-01: thùng gỗ trên ván nghiêng.
import { type Experiment, num, shapes } from "@piochio/game-kit";
import { Color } from "three";
import { BAND, BOARD, CRATE, FORCE, GROUND, INK, SKY } from "./art/colors.ts";
import { incline } from "./rules.ts";

const { arrow, box, group, label, place, podium } = shapes;
const LENGTH = 6;
/** Quãng trượt trên ván, mét (bằng đơn vị cảnh). */
const RUN = 4;

export const inclineLab: Experiment = {
  slug: "mat-nghieng",
  name: "Mặt nghiêng",
  question: "Buông tay ra thì vật sẽ thế nào?",
  choices: ["Vật trượt xuống", "Vật đứng yên"],
  controls: [
    { key: "angle", label: "Độ dốc", unit: "°", min: 5, max: 45, step: 1, value: 30 },
    { key: "mu", label: "Hệ số ma sát", unit: "", min: 0, max: 1, step: 0.05, value: 0.2 },
    { key: "mass", label: "Khối lượng", unit: "kg", min: 0.5, max: 5, step: 0.5, value: 2 },
  ],
  assumptions:
    "Bỏ qua sức cản không khí. Lấy g = 9,8 m/s². Một hệ số ma sát cho cả lúc đứng yên và lúc trượt. Đường trượt dài 4 m.",
  solve({ angle = 30, mu = 0.2, mass = 2 }) {
    const it = incline(angle, mu, mass);
    const seconds = it.slides ? Math.sqrt((2 * RUN) / it.acceleration) : 1.5;
    return {
      answer: it.slides ? 0 : 1,
      seconds: Math.min(seconds, 6),
      explain: it.slides
        ? "Thành phần trọng lực dọc ván lớn hơn lực ma sát (tan α > μ)."
        : "Lực ma sát cân bằng thành phần trọng lực dọc ván (tan α ≤ μ).",
      readings: [
        ["Trọng lực P", `${num(it.weight, 1)} N`],
        ["Phản lực N", `${num(it.normal, 1)} N`],
        ["Lực ma sát", `${num(it.friction, 1)} N`],
        ["P dọc ván", `${num(it.along, 1)} N`],
        ["Gia tốc a", `${num(it.acceleration)} m/s²`],
        ...(it.slides
          ? ([["Thời gian trượt 4 m", `${num(seconds)} s`]] as [string, string][])
          : []),
      ],
    };
  },
  async build(ctx, root) {
    ctx.scene.background = new Color(SKY.incline);
    ctx.setView({ position: [0.3, 3.3, 11.5], target: [0.1, 2.1, 0], fov: 34, minAspect: 1.3 });

    // Ván quay quanh đầu thấp ở bên trái của người xem; thùng và thước góc đi theo.
    const board = group(place(box(LENGTH, 0.22, 1.6, BOARD), [LENGTH / 2, -0.11, 0]));
    board.position.set(-3, 0.35, 0);
    const crate = group(
      box(0.9, 0.9, 0.9, CRATE, 0.07),
      place(box(0.94, 0.14, 0.94, BAND, 0.02), [0, 0.22, 0]),
      place(box(0.94, 0.14, 0.94, BAND, 0.02), [0, -0.22, 0]),
    );
    board.add(crate);
    const post = box(0.3, 1, 0.5, BAND, 0.04);
    let degrees = label("α", { color: INK, background: shapes.COLORS.white, height: 0.5 });
    const weight = arrow(FORCE.weight);
    const normal = arrow(FORCE.normal);
    const friction = arrow(FORCE.friction);
    root.add(
      place(podium(5.6, GROUND.incline), [0, 0, -0.3]),
      board,
      post,
      degrees,
      weight.object,
      normal.object,
      friction.object,
    );

    let angle = 0;
    let acceleration = 0;
    let time = -1;
    /** Đặt thùng đã trượt `gone` mét tính từ gần đầu cao. */
    const put = (gone: number) => {
      const along = LENGTH - 0.7 - gone;
      crate.position.set(along, 0.45, 0);
    };
    const forces = (values: Record<string, number>, shown: boolean) => {
      const it = incline(angle, values.mu as number, values.mass as number);
      board.updateMatrixWorld(true);
      const at = crate.getWorldPosition(crate.position.clone());
      const from: [number, number, number] = [at.x, at.y, 0.5];
      const rad = (angle * Math.PI) / 180;
      const k = 1.7 / Math.max(it.weight, 1);
      weight.set(from, [0, -it.weight * k, 0], `P = ${num(it.weight, 1)} N`, [0.7, 0.1, 0]);
      normal.set(
        from,
        [-Math.sin(rad) * it.normal * k, Math.cos(rad) * it.normal * k, 0],
        `N = ${num(it.normal, 1)} N`,
      );
      friction.set(
        from,
        [Math.cos(rad) * it.friction * k, Math.sin(rad) * it.friction * k, 0],
        `Ma sát ${num(it.friction, 1)} N`,
        [0.8, 0.15, 0],
      );
      for (const force of [weight, normal, friction]) force.object.visible &&= shown;
    };
    const set = (values: Record<string, number>) => {
      angle = values.angle as number;
      const rad = (angle * Math.PI) / 180;
      board.rotation.z = rad;
      const rise = Math.sin(rad) * LENGTH * 0.9;
      post.scale.y = Math.max(0.05, rise);
      post.position.set(-3 + Math.cos(rad) * LENGTH * 0.9, 0.2 + rise / 2, -0.9);
      root.remove(degrees);
      degrees.geometry.dispose();
      degrees = label(`α = ${num(angle)}°`, {
        color: INK,
        background: shapes.COLORS.white,
        height: 0.5,
      });
      degrees.position.set(-2, 0.4, 1.4);
      root.add(degrees);
    };

    return {
      preview(values) {
        time = -1;
        set(values);
        put(0);
        forces(values, false);
      },
      start(values) {
        set(values);
        acceleration = incline(angle, values.mu as number, values.mass as number).acceleration;
        time = 0;
        put(0);
        forces(values, true);
      },
      finish(values) {
        time = -1;
        set(values);
        const it = incline(angle, values.mu as number, values.mass as number);
        // Dừng giữa đường để mũi tên còn nằm trong khung.
        put(it.slides ? RUN * 0.6 : 0);
        forces(values, true);
      },
      update(dt) {
        if (time < 0 || acceleration === 0) return;
        time += dt;
        put(Math.min(RUN, (acceleration * time * time) / 2));
      },
    };
  },
};
