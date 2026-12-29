// Một mảnh bìa hình chữ nhật đứng, dựng ở cạnh 1 rồi co giãn theo số đo.
import { shapes } from "@piochio/game-kit";

/** Một đơn vị độ dài bằng bấy nhiêu đơn vị cảnh. */
export const UNIT = 0.55;

export function piece(color: string) {
  const object = shapes.box(1, 1, 0.3, color, 0.02);
  return {
    object,
    /** Góc dưới trái (x, y) và hai cạnh, theo đơn vị độ dài; `turn` là góc xoay. */
    put(x: number, y: number, width: number, height: number, turn = 0, depth = 0) {
      object.visible = width > 0 && height > 0;
      const turned = Math.abs(turn) > Math.PI / 4;
      object.scale.set(Math.max(0.001, width * UNIT), Math.max(0.001, height * UNIT), 1);
      // Đã xoay một phần tư vòng thì hai cạnh đổi chỗ trên màn hình.
      const [across, up] = turned ? [height, width] : [width, height];
      object.position.set((x + across / 2) * UNIT, (y + up / 2) * UNIT + 0.25, depth);
      object.rotation.z = turn;
    },
  };
}
