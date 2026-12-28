// Ba thí nghiệm tính bằng công thức (thiết kế asset 3D, mục 6). Hình chỉ vẽ theo số.

export const G = 9.8;

export interface Incline {
  weight: number;
  /** Phản lực của mặt ván. */
  normal: number;
  /** Thành phần trọng lực dọc mặt ván. */
  along: number;
  friction: number;
  slides: boolean;
  acceleration: number;
}

/** Vật trượt khi tan α > μ. Một hệ số ma sát cho cả lúc đứng yên và lúc trượt. */
export function incline(degrees: number, mu: number, mass: number): Incline {
  const angle = (degrees * Math.PI) / 180;
  const weight = mass * G;
  const normal = weight * Math.cos(angle);
  const along = weight * Math.sin(angle);
  const slides = Math.tan(angle) > mu + 1e-9;
  return {
    weight,
    normal,
    along,
    friction: slides ? mu * normal : along,
    slides,
    acceleration: slides ? G * (Math.sin(angle) - mu * Math.cos(angle)) : 0,
  };
}

/** Người đứng cách gối trái `x` mét trên tấm ván đều dài `length`. */
export function beam(person: number, board: number, x: number, length = 4) {
  const right = (person * x) / length + board / 2;
  return { left: person + board - right, right };
}

/** Thả từ độ cao `height`, hệ số nảy `e`. */
export function drop(height: number, e: number) {
  return {
    time: Math.sqrt((2 * height) / G),
    speed: Math.sqrt(2 * G * height),
    next: e * e * height,
  };
}

export interface Bounce {
  /** Độ cao của đáy bóng lúc `t`. */
  height: number;
  done: boolean;
}

/** Độ cao theo thời gian qua `bounces` lần nảy. */
export function bounceAt(h: number, e: number, t: number, bounces = 3): Bounce {
  let { time } = drop(h, e);
  if (t < time) return { height: h - (G * t * t) / 2, done: false };
  let rest = t - time;
  let top = h;
  for (let i = 0; i < bounces; i++) {
    top *= e * e;
    time = Math.sqrt((2 * top) / G);
    if (rest < 2 * time)
      return { height: Math.max(0, top - (G * (rest - time) ** 2) / 2), done: false };
    rest -= 2 * time;
  }
  return { height: 0, done: true };
}

/** Tổng thời gian rơi và nảy `bounces` lần. */
export function bounceSeconds(h: number, e: number, bounces = 3): number {
  let total = drop(h, e).time;
  for (let i = 1; i <= bounces; i++) total += 2 * drop(h * e ** (2 * i), e).time;
  return total;
}
