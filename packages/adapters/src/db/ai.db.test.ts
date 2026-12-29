import { randomUUID } from "node:crypto";
import type { Actor, AiProvider } from "@piochio/core";
import {
  AiProviderError,
  demoAiTool,
  examAiTool,
  generateWithAi,
  getCredits,
  lessonAiTool,
} from "@piochio/core";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { mockAiProvider } from "../ai/mock.ts";
import { expireAiReservations } from "../jobs/cleanup.ts";
import { testDatabase } from "../test/database.ts";
import { aiUnitOfWork } from "./ai.ts";

let env: Awaited<ReturnType<typeof testDatabase>>;
/** Thứ Hai 28/12/2026, 9 giờ sáng giờ Việt Nam. */
let now = new Date("2026-12-28T02:00:00Z");
let calls = 0;

const rows = async (query: string, values: unknown[] = []) =>
  (await env.db.$client.query(query, values)).rows;

const counting = (inner: AiProvider): AiProvider => ({
  generate: (prompt, options) => {
    calls += 1;
    return inner.generate(prompt, options);
  },
});

type Over = Partial<Parameters<typeof generateWithAi>[0]>;
const deps = (over: Over = {}) => ({
  uow: aiUnitOfWork(env.db),
  clock: { now: () => now },
  provider: counting(mockAiProvider({ delayMs: 20 })),
  tools: new Map([lessonAiTool, examAiTool, demoAiTool].map((t) => [t.key, t as never])),
  weeklyCredits: 5,
  monthlyBudgetVnd: 1_000_000,
  termsVersion: "v1",
  ...over,
});

const addUser = async (email: string, confirmed = true) =>
  (
    await rows(
      `insert into users (name, email, terms_version, terms_accepted_at, teacher_confirmed_at)
       values ('[Mẫu]', $1, 'v1', now(), case when $2 then now() end) returning id`,
      [email, confirmed],
    )
  )[0]?.id as string;

const teacher = async (confirmed = true): Promise<Extract<Actor, { kind: "teacher" }>> => ({
  kind: "teacher",
  userId: await addUser(`${randomUUID()}@example.com`, confirmed),
});

const demo = (input: object = { topic: "nước" }, key: string = randomUUID()) => ({
  toolKey: "demo" as const,
  input,
  idempotencyKey: key,
});
const history = (userId: string) =>
  rows("select status, actual_vnd, error_code from ai_requests where user_id = $1", [userId]);

beforeAll(async () => {
  env = await testDatabase();
});
afterAll(() => env.close());
beforeEach(async () => {
  now = new Date("2026-12-28T02:00:00Z");
  calls = 0;
  await rows("delete from ai_requests");
});

describe("gọi AI", () => {
  test("BR-07: còn 1 lượt, gửi 10 yêu cầu cùng lúc thì đúng 1 yêu cầu chạy", async () => {
    const actor = await teacher();
    const one = generateWithAi(deps({ weeklyCredits: 1 }));
    const results = await Promise.all(Array.from({ length: 10 }, () => one(actor, demo())));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => !r.ok && r.error.code === "NO_CREDIT")).toHaveLength(9);
    expect(calls).toBe(1);
  });

  test("FR-TK-02: gửi lại cùng khóa chống trùng thì không tốn thêm lượt", async () => {
    const actor = await teacher();
    const key = randomUUID();
    const run = generateWithAi(deps());
    const [first, during] = await Promise.all([
      run(actor, demo(undefined, key)),
      run(actor, demo(undefined, key)),
    ]);
    const after = await run(actor, demo(undefined, key));
    expect([first.ok, during.ok].filter(Boolean)).toHaveLength(1);
    expect(after).toMatchObject({ ok: false, error: { code: "ALREADY_DONE" } });
    expect(calls).toBe(1);
    const credits = await getCredits(deps())(actor);
    expect(credits).toMatchObject({ ok: true, value: { left: 4, total: 5 } });
  });

  test("BR-10: chưa xác nhận là giáo viên, điều khoản cũ và khách đều bị từ chối", async () => {
    const run = generateWithAi(deps());
    expect(await run({ kind: "guest" }, demo())).toMatchObject({
      error: { code: "UNAUTHENTICATED" },
    });
    expect(await run(await teacher(false), demo())).toMatchObject({
      error: { code: "NOT_CONFIRMED" },
    });
    expect(
      await generateWithAi(deps({ termsVersion: "v2" }))(await teacher(), demo()),
    ).toMatchObject({ error: { code: "TERMS_OUTDATED" } });
    expect(calls).toBe(0);
  });

  test("FR-TK-04: gỡ một thành viên chưa xác nhận tuổi thì lần gọi kế tiếp bị từ chối", async () => {
    const email = `${randomUUID()}@example.com`;
    const userId = await addUser(email, false);
    const run = generateWithAi(deps());
    expect((await run({ kind: "member", email, name: "[Mẫu]" }, demo())).ok).toBe(true);
    // Gỡ khỏi `members` thì phiên đó thành tài khoản thường.
    expect(await run({ kind: "teacher", userId }, demo())).toMatchObject({
      error: { code: "NOT_CONFIRMED" },
    });
  });

  test("BR-07: AI lỗi, sai định dạng, quá hạn hoặc bị hủy thì trả lượt, tiền vẫn ghi", async () => {
    const actor = await teacher();
    const run = generateWithAi(deps());
    expect(await run(actor, demo({ topic: "a", mode: "error" }))).toMatchObject({
      error: { code: "AI_FAILED" },
    });
    expect(await run(actor, demo({ topic: "a", mode: "bad" }))).toMatchObject({
      error: { code: "AI_FAILED" },
    });
    const quick = generateWithAi(
      deps({ tools: new Map([["demo", { ...demoAiTool, timeoutMs: 30 } as never]]) }),
    );
    expect(await quick(actor, demo({ topic: "a", mode: "slow" }))).toMatchObject({
      error: { code: "AI_TIMEOUT" },
    });
    const cancel = new AbortController();
    setTimeout(() => cancel.abort(), 100);
    expect(await run(actor, demo({ topic: "a", mode: "slow" }), cancel.signal)).toMatchObject({
      error: { code: "AI_FAILED" },
    });
    const billed = generateWithAi(
      deps({
        provider: {
          generate: async () => {
            throw new AiProviderError("lỗi", 300);
          },
        },
      }),
    );
    await billed(actor, demo());

    const made = await history(actor.userId);
    expect(made.map((r) => r.status)).toEqual(Array(5).fill("failed"));
    expect(made.map((r) => [r.error_code, r.actual_vnd]).sort()).toEqual(
      [
        ["bad_format", 100],
        ["cancelled", 500],
        ["provider", 0],
        ["provider", 300],
        ["timeout", 500],
      ].sort(),
    );
    expect(await getCredits(deps())(actor)).toMatchObject({ value: { left: 5 } });
  });

  test("NFR-07: chạm trần ngày rồi trần tháng thì từ chối, tính cả tiền đang giữ", async () => {
    const actor = await teacher();
    // Tháng 12 có 31 ngày: trần ngày = 31.000 / 31 = 1.000đ, đủ đúng 2 lượt thử.
    const day = generateWithAi(deps({ monthlyBudgetVnd: 31_000 }));
    const both = await Promise.all([day(actor, demo()), day(actor, demo()), day(actor, demo())]);
    expect(both.filter((r) => r.ok)).toHaveLength(2);
    expect(both.find((r) => !r.ok)).toMatchObject({
      error: { code: "BUDGET_REACHED", resetAt: new Date("2026-12-29T00:00:00+07:00") },
    });
    const month = await generateWithAi(deps({ monthlyBudgetVnd: 600 }))(actor, demo());
    expect(month).toMatchObject({
      error: { code: "BUDGET_REACHED", resetAt: new Date("2027-01-01T00:00:00+07:00") },
    });
  });

  test("BR-07: qua 0 giờ thứ Hai (giờ Việt Nam) thì có lượt mới", async () => {
    const actor = await teacher();
    const run = generateWithAi(deps({ weeklyCredits: 1 }));
    now = new Date("2027-01-03T16:59:00Z"); // Chủ nhật 23:59
    expect((await run(actor, demo())).ok).toBe(true);
    expect(await run(actor, demo())).toMatchObject({
      error: { code: "NO_CREDIT", resetAt: new Date("2027-01-04T00:00:00+07:00") },
    });
    now = new Date("2027-01-03T17:00:00Z"); // thứ Hai 0:00
    expect((await run(actor, demo())).ok).toBe(true);
  });

  test("lượt giữ quá 5 phút được trả; kết quả về sau đó bị bỏ", async () => {
    const actor = await teacher();
    const late = generateWithAi(
      deps({
        provider: {
          generate: async () => {
            await rows("update ai_requests set created_at = now() - interval '6 minutes'");
            await expireAiReservations(env.db);
            return { output: { lines: ["muộn"] }, costVnd: 1, model: "mock" };
          },
        },
      }),
    );
    expect(await late(actor, demo())).toMatchObject({ error: { code: "AI_TIMEOUT" } });
    expect(await history(actor.userId)).toMatchObject([{ status: "expired", actual_vnd: 500 }]);
    expect(await getCredits(deps())(actor)).toMatchObject({ value: { left: 5 } });
  });

  test("BR-07: soạn đề phải đúng số câu và bốn lựa chọn khác nhau", async () => {
    const actor = await teacher();
    const input = {
      mon: "toan",
      lop: "8",
      loai: "15 phút",
      pv: "x",
      tn: "3",
      tl: "1",
      muc: "vua",
      nd: "",
    };
    const request = () => ({ toolKey: "exam" as const, input, idempotencyKey: randomUUID() });
    const good = await generateWithAi(deps())(actor, request());
    expect(good).toMatchObject({ ok: true, value: { creditsLeft: 4 } });
    const short = generateWithAi(
      deps({
        provider: {
          generate: async () => ({ output: { choices: [], essays: [] }, costVnd: 1, model: "m" }),
        },
      }),
    );
    expect(await short(actor, request())).toMatchObject({ error: { code: "AI_FAILED" } });
    const lesson = await generateWithAi(deps())(actor, {
      toolKey: "lesson",
      input: { mon: "toan", lop: "8", sach: "a", tiet: "1", ten: "Bài", nd: "" },
      idempotencyKey: randomUUID(),
    });
    expect(lesson.ok).toBe(true);
  });

  test("BR-07: hủy quá 3 lần một ngày thì mất lượt, một người không làm cả trang hết phần AI", async () => {
    const actor = await teacher();
    const lesson = () => ({
      toolKey: "lesson" as const,
      input: { mon: "toan", lop: "8", sach: "a", tiet: "1", ten: "Bài", nd: "" },
      idempotencyKey: randomUUID(),
    });
    const cancelOne = () => {
      const cancel = new AbortController();
      setTimeout(() => cancel.abort(), 5);
      return generateWithAi(deps())(actor, lesson(), cancel.signal);
    };
    for (let i = 0; i < 3; i += 1) await cancelOne();
    expect(await getCredits(deps())(actor)).toMatchObject({ value: { left: 5, freeCancels: 0 } });
    await cancelOne();
    expect(await getCredits(deps())(actor)).toMatchObject({ value: { left: 4 } });
    for (let i = 0; i < 4; i += 1) await cancelOne();
    expect(await cancelOne()).toMatchObject({ error: { code: "NO_CREDIT" } });
    expect((await generateWithAi(deps())(await teacher(), lesson())).ok).toBe(true);
    now = new Date("2026-12-29T02:00:00Z");
    expect(await getCredits(deps())(actor)).toMatchObject({ value: { left: 0, freeCancels: 3 } });
  });
});

describe("soạn kế hoạch bài dạy", () => {
  const lesson = () => ({
    toolKey: "lesson" as const,
    input: { mon: "toan", lop: "8", sach: "Cánh Diều", tiet: "1", ten: "Bài", nd: "" },
    idempotencyKey: randomUUID(),
  });

  test("FR-MSB-02: quá hạn thì báo lỗi và trả lượt, tạo lại mỗi lần tính thêm một lượt", async () => {
    const actor = await teacher();
    const left = async () => {
      const credits = await getCredits(deps())(actor);
      return credits.ok ? credits.value.left : undefined;
    };
    expect(lessonAiTool.timeoutMs).toBe(60_000);
    const slow = generateWithAi(
      deps({
        provider: mockAiProvider({ delayMs: 500 }),
        tools: new Map([["lesson", { ...lessonAiTool, timeoutMs: 20 } as never]]),
      }),
    );
    expect(await slow(actor, lesson())).toMatchObject({ error: { code: "AI_TIMEOUT" } });
    expect(await left()).toBe(5);
    const run = generateWithAi(deps());
    expect((await run(actor, lesson())).ok).toBe(true);
    expect((await run(actor, lesson())).ok).toBe(true);
    expect(await left()).toBe(3);
  });
});
