/** Luật màu (kế hoạch 4.1, frontend mục 7): mã màu chỉ ở tokens.css và art/, không có màu tím. */

export type ColorProblem = { line: number; value: string; reason: "lac" | "tim" };

const literal =
  /(?<![&\w])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])|\b(?:rgb|hsl)a?\([^)]*\)|\b(?:rebeccapurple|purple|violet|fuchsia|magenta|orchid|plum|lavender)\b/gi;

const allowed = /(^|\/)(styles\/tokens\.css|art\/.+)$/;

/** [sắc độ 0-360, độ bão hòa, độ sáng] */
function toHsl(value: string): [number, number, number] | null {
  const numbers = value.match(/[\d.]+/g)?.map(Number) ?? [];
  if (/^hsl/i.test(value)) {
    return [numbers[0] ?? 0, (numbers[1] ?? 0) / 100, (numbers[2] ?? 0) / 100];
  }
  let rgb = numbers.slice(0, 3);
  if (value.startsWith("#")) {
    const hex = value.slice(1);
    const full = hex.length < 6 ? [...hex].map((c) => c + c).join("") : hex;
    rgb = [0, 2, 4].map((i) => Number.parseInt(full.slice(i, i + 2), 16));
  }
  const [r = 0, g = 0, b = 0] = rgb.map((n) => n / 255);
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  if (delta === 0) return null;
  const lightness = max - delta / 2;
  const sector =
    max === r ? ((g - b) / delta + 6) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  return [sector * 60, delta / (1 - Math.abs(2 * lightness - 1)), lightness];
}

function isPurple(value: string): boolean {
  if (/^[a-z]+$/i.test(value)) return true;
  const hsl = toHsl(value);
  if (!hsl) return false;
  const [hue, saturation, lightness] = hsl;
  return hue >= 250 && hue <= 320 && saturation > 0.2 && lightness > 0.1 && lightness < 0.95;
}

export function findColorProblems(path: string, text: string): ColorProblem[] {
  const free = allowed.test(path.replaceAll("\\", "/"));
  return text.split("\n").flatMap((content, index) =>
    [...content.matchAll(literal)].flatMap(([value]) => {
      const reason = isPurple(value) ? "tim" : free ? null : "lac";
      return reason ? [{ line: index + 1, value, reason } as const] : [];
    }),
  );
}
