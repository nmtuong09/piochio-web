export declare function sach(...args: unknown[]): string;
export declare function canhLon(): string;
export declare const capNV: Record<string, () => string>;
export declare function dauNV(level: string): string;
export declare const aiNV: Record<"co" | "hs" | "ph", () => string>;
export declare function banVo(pose?: string, className?: string): string;
export declare function sao(...args: unknown[]): string;
export declare function maybay(...args: unknown[]): string;
export declare function nv(
  who: string,
  x: number,
  y: number,
  scale: number,
  options?: Record<string, unknown>,
): string;
export declare function vo(x: number, y: number, scale: number, pose?: string): string;
export declare function svg(viewBox: string, inner: string, className?: string): string;
