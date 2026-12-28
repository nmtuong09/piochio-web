export type Scene3d = {
  dat(state: Record<string, number>): void;
  bam(handler: (value: number) => void): void;
  huy(): void;
  vui(): void;
  buon(): void;
  nhay(index?: number): void;
  lac(index?: number): void;
  quay(done: (value: number) => void): void;
  dung(index?: number): void;
};
/** Trả null khi máy không có WebGL. */
export declare function mo(
  element: HTMLElement,
  kind: string,
  options?: Record<string, unknown>,
): Scene3d | null;
