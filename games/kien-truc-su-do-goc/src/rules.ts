// Luật đo góc, hàm thuần.

export interface Level {
  name: string;
  item: string;
  /** min = max: phải dựng đúng số đo (sai số 3°); khác nhau: chỉ cần đúng loại góc. */
  min: number;
  max: number;
}

export const TOLERANCE = 3;

export function kindOf(angle: number): string {
  if (angle <= 0) return "góc không";
  if (angle < 90) return "góc nhọn";
  if (angle === 90) return "góc vuông";
  if (angle < 180) return "góc tù";
  return "góc bẹt";
}

export const clamp = (angle: number) => Math.min(180, Math.max(0, Math.round(angle)));

export function fits(level: Level, angle: number): boolean {
  if (level.min === level.max) return Math.abs(angle - level.min) <= TOLERANCE;
  return angle >= level.min && angle <= level.max;
}

export function advice(level: Level, angle: number): string {
  const low = angle < level.min;
  return `Góc đang là ${angle}°, là ${kindOf(angle)}. Cần ${low ? "mở rộng" : "khép bớt"} thêm.`;
}
