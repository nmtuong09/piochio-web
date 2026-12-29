/**
 * Khung chung của mọi API (thiết kế kiến trúc mục 6): kiểm Origin, đọc phiên, kiểm vai,
 * giới hạn tần suất, kiểm dữ liệu, gọi use case, đổi Result thành HTTP, ghi nhật ký.
 */
import { randomUUID } from "node:crypto";
import type { Actor, Result } from "@piochio/core";
import type { z } from "zod";

export type ApiError = {
  code:
    | "INVALID"
    | "UNAUTHENTICATED"
    | "FORBIDDEN"
    | "NOT_FOUND"
    | "CONFLICT"
    | "INCOMPLETE"
    | "RATE_LIMITED"
    | "NOT_CONFIRMED"
    | "TERMS_OUTDATED"
    | "ALREADY_DONE"
    | "NO_CREDIT"
    | "FILM_IN_PROGRESS"
    | "REPORT_LIMIT"
    | "DOCUMENT_LIMIT"
    | "EMAIL_TAKEN"
    | "NAME_TAKEN"
    | "IS_ADMIN"
    | "NOT_USED"
    | "BUDGET_REACHED"
    | "AI_FAILED"
    | "AI_TIMEOUT"
    | "INTERNAL";
  fields?: string[];
  /** Chỗ còn thiếu khi đăng, để biểu mẫu chỉ đúng ô. */
  gaps?: { field: string; label: string }[];
  retryAt?: Date;
  /** Lúc có lượt mới, hoặc trang hết chạm trần. */
  resetAt?: Date;
};

const ERRORS: Record<ApiError["code"], [number, string]> = {
  INVALID: [422, "Dữ liệu chưa đúng. Thầy cô xem lại các ô đã nhập."],
  UNAUTHENTICATED: [401, "Thầy cô đăng nhập để làm việc này."],
  FORBIDDEN: [403, "Tài khoản này không làm được việc này."],
  NOT_FOUND: [404, "Không tìm thấy. Thầy cô tải lại trang."],
  CONFLICT: [409, "Có người vừa sửa. Tải lại để xem bản mới."],
  INCOMPLETE: [422, "Chưa đủ để đăng. Xem phần còn thiếu."],
  RATE_LIMITED: [429, "Thầy cô gửi hơi nhiều. Đợi một lúc rồi thử lại."],
  NOT_CONFIRMED: [403, "Thầy cô xác nhận là giáo viên trước khi dùng AI."],
  TERMS_OUTDATED: [403, "Điều khoản đã thay đổi. Thầy cô đồng ý lại rồi dùng tiếp."],
  ALREADY_DONE: [409, "Yêu cầu này đã chạy rồi. Thầy cô tải lại trang."],
  NO_CREDIT: [409, "Thầy cô đã dùng hết lượt tuần này."],
  FILM_IN_PROGRESS: [409, "Thầy cô đang có một phim làm dở. Xong phim đó rồi làm phim mới."],
  REPORT_LIMIT: [429, "Thầy cô đã gửi 5 báo cáo hôm nay. Mai gửi tiếp, hoặc viết email cho nhóm."],
  DOCUMENT_LIMIT: [409, "Đã đủ 100 bài. Thầy cô xóa bớt bài cũ rồi lưu."],
  EMAIL_TAKEN: [409, "Email này đã là thành viên."],
  NAME_TAKEN: [409, "Đã có thành viên dùng tên này."],
  IS_ADMIN: [409, "Người này là quản trị viên. Bỏ quyền bằng pnpm admin:set rồi mới gỡ được."],
  NOT_USED: [403, "Chơi thử hoặc tải mục này một lần khi đã đăng nhập, rồi thầy cô chấm được."],
  BUDGET_REACHED: [409, "Trang đã dùng hết phần AI. Lượt của thầy cô vẫn còn."],
  AI_FAILED: [502, "AI chưa làm xong. Lượt này không bị trừ."],
  AI_TIMEOUT: [504, "AI trả lời quá lâu. Lượt này không bị trừ."],
  INTERNAL: [500, "Trang đang có lỗi. Thầy cô thử lại sau ít phút."],
};

export const BROWSER_COOKIE = "piochio_bid";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type RateLimit = { key: string; max: number; windowSeconds: number; total: number };

export type RouteDeps = {
  appOrigin: string;
  actorOf(headers: Headers): Promise<Actor> | Actor;
  hit(
    key: string,
    max: number,
    windowSeconds: number,
  ): Promise<{ allowed: true } | { allowed: false; retryAt: Date }>;
  log(entry: Record<string, string | number>): void;
};

type Context<P, B> = {
  actor: Actor;
  params: P;
  body: B;
  browserId: string;
  request: Request;
};

export type RouteSpec<P, B> = {
  /** Đường dẫn mẫu, để ghi nhật ký (không ghi mã thật). */
  path: string;
  params?: z.ZodType<P>;
  body?: z.ZodType<B>;
  /** `user`: phải đăng nhập, chặn khách trước khi đếm để khách không làm đầy trần chung. */
  actor?: "anyone" | "user" | "member";
  rateLimit?: RateLimit;
  handler(context: Context<P, B>): Promise<Result<unknown, ApiError> | Response>;
};

function readCookies(header: string | null) {
  const pairs = (header ?? "").split(";").flatMap((part): [string, string][] => {
    const at = part.indexOf("=");
    return at < 0 ? [] : [[part.slice(0, at).trim(), part.slice(at + 1).trim()]];
  });
  return new Map(pairs);
}

export const createRoute =
  (deps: () => RouteDeps) =>
  <P = undefined, B = undefined>(spec: RouteSpec<P, B>) =>
  async (request: Request, route: { params: Promise<unknown> }): Promise<Response> => {
    const started = Date.now();
    const requestId = randomUUID();
    let role = "guest";
    const finish = (response: Response) => {
      response.headers.set("X-Request-Id", requestId);
      deps().log({
        requestId,
        path: spec.path,
        status: response.status,
        ms: Date.now() - started,
        role,
      });
      return response;
    };
    const fail = (error: ApiError) => {
      const [status, message] = ERRORS[error.code];
      return finish(Response.json({ ...error, message, requestId }, { status }));
    };

    try {
      const { appOrigin, actorOf, hit } = deps();
      const reads = request.method === "GET" || request.method === "HEAD";
      if (!reads && request.headers.get("origin") !== appOrigin) return fail({ code: "FORBIDDEN" });

      const cookies = readCookies(request.headers.get("cookie"));
      const actor = await actorOf(request.headers);
      role = actor.kind;
      if (spec.actor === "member" && actor.kind !== "member") return fail({ code: "NOT_FOUND" });

      if (spec.actor === "user" && actor.kind === "guest") {
        return fail({ code: "UNAUTHENTICATED" });
      }

      const known = cookies.get(BROWSER_COOKIE);
      const browserId = known && UUID.test(known) ? known.toLowerCase() : randomUUID();

      // Thành viên nhóm không có mã trình duyệt, đếm theo tên. API bắt đăng nhập thì đếm theo tài
      // khoản, để bỏ cookie cũng không thành người mới.
      const who =
        actor.kind === "member"
          ? actor.name
          : actor.kind === "teacher" && spec.actor === "user"
            ? actor.userId
            : browserId;
      if (spec.rateLimit) {
        const { key, max, windowSeconds, total } = spec.rateLimit;
        // Trình duyệt bỏ cookie thì có mã mới mỗi lần, nên có thêm trần chung.
        for (const [bucket, limit] of [
          [`${key}:${who}`, max],
          [`${key}:*`, total],
        ] as const) {
          const result = await hit(bucket, limit, windowSeconds);
          if (!result.allowed) return fail({ code: "RATE_LIMITED", retryAt: result.retryAt });
        }
      }

      const params = spec.params?.safeParse(await route.params);
      if (params && !params.success) return fail({ code: "NOT_FOUND" });
      const body = spec.body?.safeParse(await request.json().catch(() => undefined));
      if (body && !body.success) {
        return fail({ code: "INVALID", fields: body.error.issues.map((i) => i.path.join(".")) });
      }

      const outcome = await spec.handler({
        actor,
        params: params?.data as P,
        body: body?.data as B,
        browserId,
        request,
      });
      if (!(outcome instanceof Response) && !outcome.ok) return fail(outcome.error);
      const response = outcome instanceof Response ? outcome : Response.json(outcome.value);
      // Mã trình duyệt ngẫu nhiên, 12 tháng. Thành viên nhóm không bị ghi gì.
      if (!reads && known !== browserId && actor.kind !== "member") {
        const secure = appOrigin.startsWith("https:") ? "; Secure" : "";
        response.headers.append(
          "Set-Cookie",
          `${BROWSER_COOKIE}=${browserId}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secure}`,
        );
      }
      return finish(response);
    } catch (error) {
      // Chỉ ghi loại lỗi: thông báo lỗi database có thể kèm dữ liệu người dùng.
      deps().log({
        requestId,
        path: spec.path,
        error: error instanceof Error ? error.name : "unknown",
      });
      return fail({ code: "INTERNAL" });
    }
  };
