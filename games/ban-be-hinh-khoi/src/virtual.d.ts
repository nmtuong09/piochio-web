declare module "virtual:data" {
  export const MASCOT: string;
  export const POSTER: string;
  /** Tên file âm thanh (không đuôi) → data URL, từ thư mục audio/ nếu có. */
  export const VOICES: Record<string, string>;
}
