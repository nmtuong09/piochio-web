import { describe, expect, it } from "vitest";
import { parseEnv, webEnvSchema, workerEnvSchema } from "./env.ts";

const valid = {
  DATABASE_URL: "postgres://piochio_app:x@127.0.0.1:5434/piochio",
  APP_ORIGIN: "http://localhost:3000",
  APPS_ORIGIN: "http://127.0.0.1:4000",
  AUTH_SECRET: "a".repeat(64),
  PREVIEW_SECRET: "b".repeat(64),
};
const web = (extra: Record<string, string | undefined> = {}, production = false) =>
  parseEnv(webEnvSchema, { ...valid, ...extra }, production);

describe("biến môi trường của web", () => {
  it("đủ biến bắt buộc thì nhận, biến còn lại lấy mặc định", () => {
    const env = web();
    expect(env).toMatchObject({
      DEV_LOGIN: false,
      STORAGE_DRIVER: "local",
      EMAIL_DRIVER: "outbox",
      AI_PROVIDER: "mock",
      AI_WEEKLY_CREDITS: 5,
      VIDEO_WEEKLY_LIMIT: 1,
      AI_MONTHLY_BUDGET_VND: 1_000_000,
      LESSON_PLANNER: false,
      EXAM_BUILDER: false,
      GAME_WORKSHOP: false,
      VIDEO_MAKER: false,
    });
  });

  it.each(Object.keys(valid))("thiếu %s thì nói đúng tên biến", (name) => {
    expect(() => web({ [name]: undefined })).toThrow(`${name}: thiếu`);
  });

  it("biến để trống tính như không có", () => {
    expect(() => web({ DATABASE_URL: "" })).toThrow("DATABASE_URL: thiếu");
    expect(web({ GOOGLE_CLIENT_ID: "" }).GOOGLE_CLIENT_ID).toBeUndefined();
  });

  it("không in giá trị của biến sai ra lỗi", () => {
    expect(() => web({ AUTH_SECRET: "bi-mat-ngan" })).toThrow("AUTH_SECRET");
    expect(() => web({ AUTH_SECRET: "bi-mat-ngan" })).not.toThrow("bi-mat-ngan");
  });

  it("từ chối chuỗi mẫu chưa được sinh", () => {
    expect(() => web({ AUTH_SECRET: "__AUTH_SECRET__".repeat(4) })).toThrow("AUTH_SECRET");
  });

  it("DEV_LOGIN bật ở bản production thì không chạy", () => {
    expect(web({ DEV_LOGIN: "true" }).DEV_LOGIN).toBe(true);
    expect(() => web({ DEV_LOGIN: "true" }, true)).toThrow("DEV_LOGIN");
  });

  it("APPS_ORIGIN phải khác tên máy với trang chính, khác cổng chưa đủ", () => {
    expect(() => web({ APPS_ORIGIN: "http://localhost:4000" })).toThrow("APPS_ORIGIN");
  });

  it("địa chỉ trang không được kèm đường dẫn", () => {
    expect(() => web({ APP_ORIGIN: "http://localhost:3000/abc" })).toThrow("APP_ORIGIN");
  });
});

describe("biến môi trường của worker", () => {
  it("không đòi khóa đăng nhập và khóa xem trước", () => {
    const { AUTH_SECRET: _a, PREVIEW_SECRET: _p, ...rest } = valid;
    expect(parseEnv(workerEnvSchema, rest, false).DATABASE_URL).toBe(valid.DATABASE_URL);
  });
});
