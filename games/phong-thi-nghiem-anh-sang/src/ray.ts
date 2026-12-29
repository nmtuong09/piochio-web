// Một tia sáng thẳng có mũi tên, dài dần khi chạy.
import { shapes } from "@piochio/game-kit";
import { vector } from "./rules.ts";

export function ray(color: string) {
  const arrow = shapes.arrow(color);
  return {
    object: arrow.object,
    /** Tia đi vào điểm `at`, tới từ phía trên bên trái; `u` từ 0 đến 1. */
    into(at: [number, number], incidence: number, length: number, u: number, text = "") {
      const [dx, dy] = vector(-incidence, length);
      arrow.set(
        [at[0] + dx, at[1] + dy, 0.2],
        [-dx * u, -dy * u, 0],
        u === 1 ? text : "",
        [-0.6, 0.3, 0],
      );
    },
    /** Tia đi ra từ điểm `at`, lệch `angle` độ so với phương thẳng đứng. */
    from(at: [number, number], angle: number, length: number, u: number, text = "") {
      const [dx, dy] = vector(angle, length);
      arrow.set([at[0], at[1], 0.2], [dx * u, dy * u, 0], u === 1 ? text : "", [0.4, 0.3, 0]);
    },
  };
}
