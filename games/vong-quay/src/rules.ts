// Luật gọi số thứ tự, hàm thuần. Không nhập tên học sinh: chỉ có sĩ số.

export const SIZE = { min: 2, max: 60, start: 40 };
export const SEGMENTS = 12;

export interface Wheel {
  readonly size: number;
  /** Bật thì số đã gọi không ra lại. */
  readonly noRepeat: boolean;
  readonly called: readonly number[];
  readonly last: number | null;
}

export const newWheel = (size = SIZE.start, noRepeat = true): Wheel => ({
  size,
  noRepeat,
  called: [],
  last: null,
});

/** Đổi sĩ số thì gọi lại từ đầu. */
export function setSize(wheel: Wheel, size: number): Wheel {
  if (!Number.isFinite(size)) return wheel;
  const next = Math.min(SIZE.max, Math.max(SIZE.min, Math.round(size)));
  return next === wheel.size ? wheel : newWheel(next, wheel.noRepeat);
}

const numbers = (size: number) => Array.from({ length: size }, (_, i) => i + 1);

/** Các số còn gọi được. */
export const pool = ({ size, noRepeat, called }: Wheel) =>
  numbers(size).filter((n) => !noRepeat || !called.includes(n));

/** `random` trả số trong [0, 1). Hết số thì giữ nguyên. */
export function spin(wheel: Wheel, random: () => number): Wheel {
  const left = pool(wheel);
  const pick = left[Math.floor(random() * left.length)];
  if (pick === undefined) return wheel;
  const called = wheel.called.includes(pick) ? wheel.called : [...wheel.called, pick];
  return { ...wheel, called, last: pick };
}

/** Số ghi trên 12 ô, ô `slot` mang số trúng. Sĩ số dưới 12 thì số lặp lại. */
export function segments(size: number, pick: number, slot: number, random: () => number) {
  const others = numbers(size).filter((n) => n !== pick);
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [others[i], others[j]] = [others[j] as number, others[i] as number];
  }
  return Array.from({ length: SEGMENTS }, (_, i) =>
    i === slot ? pick : (others[i % others.length] as number),
  );
}
