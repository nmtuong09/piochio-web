// Ngưỡng của model và game (thiết kế asset 3D, mục 4 và 9), hàm thuần.

export const MODEL_LIMITS = {
  small: { triangles: 3_000, bytes: 40 * 1024 },
  character: { triangles: 12_000, bytes: 150 * 1024 },
  main: { triangles: 25_000, bytes: 250 * 1024 },
};
export type ModelKind = keyof typeof MODEL_LIMITS;

export const HTML_LIMIT = 2 * 1024 * 1024;
export const ANIMATION_NAMES = ["idle", "happy", "move"];

export interface ModelInfo {
  bytes: number;
  triangles: number;
  /** Tên vật, lưới, vật liệu, xương. */
  names: string[];
  animations: string[];
  /** Màu gốc của vật liệu, sRGB 0..1. */
  colors: [number, number, number][];
  /** Cạnh dài nhất của từng ảnh bề mặt. */
  textures: number[];
}

const isPurple = ([r, g, b]: [number, number, number]) => {
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  if (max < 0.2 || delta / max < 0.25) return false;
  const sector =
    max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  const hue = (sector * 60 + 360) % 360;
  return hue > 250 && hue < 320;
};

export function modelProblems(info: ModelInfo, kind: ModelKind): string[] {
  const limit = MODEL_LIMITS[kind];
  const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)}KB`;
  return [
    info.triangles > limit.triangles && `${info.triangles} tam giác, quá ${limit.triangles}`,
    info.bytes > limit.bytes && `nặng ${kb(info.bytes)}, quá ${kb(limit.bytes)}`,
    info.colors.length > 6 && `${info.colors.length} vật liệu, quá 6`,
    info.colors.some(isPurple) && "có màu tím",
    info.textures.length > 1 && `${info.textures.length} ảnh bề mặt, tối đa 1`,
    info.textures.some((side) => side > 512) && "ảnh bề mặt lớn hơn 512px",
    ...info.names
      .filter((name) => !/^[a-z][a-z0-9_]*$/.test(name))
      .map((name) => `tên "${name}" không phải snake_case`),
    ...info.animations
      .filter((name) => !ANIMATION_NAMES.includes(name))
      .map((name) => `cử động "${name}" không thuộc ${ANIMATION_NAMES.join(", ")}`),
  ].filter((problem) => typeof problem === "string");
}

/** File chưa có dòng trong sổ giấy phép: cột đầu của bảng ghi đường dẫn trong dấu `. */
export function missingRows(register: string, files: string[]): string[] {
  const listed = new Set([...register.matchAll(/^\|\s*`([^`]+)`/gm)].map((match) => match[1]));
  return files.filter((file) => !listed.has(file));
}
