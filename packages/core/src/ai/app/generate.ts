import type { GenerateInput } from "@piochio/contracts";
import type { Actor } from "../../shared/actor.ts";
import type { Clock } from "../../shared/clock.ts";
import { err, ok, type Result } from "../../shared/result.ts";
import { aiCalendar, dailyBudget } from "../calendar.ts";
import type { AiUnitOfWork, Settlement } from "../ports.ts";
import { type AiProvider, AiProviderError, type AiTool, FREE_CANCELS_PER_DAY } from "../tool.ts";

export type GenerateDeps = {
  uow: AiUnitOfWork;
  clock: Clock;
  provider: AiProvider;
  /** Chỉ công cụ đang bật. */
  tools: ReadonlyMap<string, AiTool>;
  weeklyCredits: number;
  monthlyBudgetVnd: number;
  termsVersion: string;
};

export type GenerateError =
  | { code: "UNAUTHENTICATED" | "NOT_CONFIRMED" | "TERMS_OUTDATED" | "NOT_FOUND" }
  | { code: "INVALID"; fields: string[] }
  | { code: "CONFLICT" | "ALREADY_DONE" | "AI_FAILED" | "AI_TIMEOUT" }
  | { code: "NO_CREDIT" | "BUDGET_REACHED"; resetAt: Date };

export type Generated = { output: unknown; creditsLeft: number };

/** Gọi hãng, bỏ cuộc khi quá hạn hoặc người dùng hủy, kể cả khi hãng không nghe tín hiệu. */
async function call(
  provider: AiProvider,
  tool: AiTool,
  input: unknown,
  cancel: AbortSignal | undefined,
) {
  const timeout = AbortSignal.timeout(tool.timeoutMs);
  const signal = cancel ? AbortSignal.any([cancel, timeout]) : timeout;
  signal.throwIfAborted();
  return new Promise<Awaited<ReturnType<AiProvider["generate"]>>>((resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    provider.generate(tool.buildPrompt(input), { signal }).then(resolve, reject);
  });
}

// BR-07, BR-10, FR-TK-02 (kế hoạch 6.4).
export const generateWithAi =
  (deps: GenerateDeps) =>
  async (
    actor: Actor,
    { toolKey, input, idempotencyKey }: GenerateInput,
    cancel?: AbortSignal,
  ): Promise<Result<Generated, GenerateError>> => {
    if (actor.kind === "guest") return err({ code: "UNAUTHENTICATED" });
    const tool = deps.tools.get(toolKey);
    if (!tool) return err({ code: "NOT_FOUND" });
    const parsed = tool.input.safeParse(input);
    if (!parsed.success) {
      return err({ code: "INVALID", fields: parsed.error.issues.map((i) => i.path.join(".")) });
    }
    const calendar = aiCalendar(deps.clock.now());

    // Giao dịch 1: giữ lượt. Đóng rồi mới gọi AI.
    const reserved = await deps.uow.run<
      { id: string; left: number; userId: string },
      GenerateError
    >(async (tx) => {
      await tx.ai.lock();
      const user = await tx.ai.user(actor);
      if (!user) return err({ code: "UNAUTHENTICATED" });
      if (actor.kind !== "member" && !user.teacherConfirmed) return err({ code: "NOT_CONFIRMED" });
      if (user.termsVersion !== deps.termsVersion) return err({ code: "TERMS_OUTDATED" });
      const earlier = await tx.ai.hasKey(user.id, idempotencyKey);
      if (earlier) return err({ code: earlier === "reserved" ? "CONFLICT" : "ALREADY_DONE" });
      const used = await tx.ai.creditsUsed(user.id, calendar.weekStart);
      if (used >= deps.weeklyCredits) {
        return err({ code: "NO_CREDIT", resetAt: calendar.weekResetAt });
      }
      const month = await tx.ai.spent(calendar.monthStart, calendar.nextMonth);
      if (month + tool.maxCostVnd > deps.monthlyBudgetVnd) {
        return err({ code: "BUDGET_REACHED", resetAt: calendar.monthResetAt });
      }
      const today = await tx.ai.spent(calendar.day, calendar.nextDay);
      if (today + tool.maxCostVnd > dailyBudget(deps.monthlyBudgetVnd, calendar.daysInMonth)) {
        return err({ code: "BUDGET_REACHED", resetAt: calendar.dayResetAt });
      }
      const id = await tx.ai.reserve({
        userId: user.id,
        idempotencyKey,
        toolKey,
        weekStart: calendar.weekStart,
        day: calendar.day,
        reservedVnd: tool.maxCostVnd,
        at: deps.clock.now(),
      });
      return ok({ id, userId: user.id, left: deps.weeklyCredits - used - 1 });
    });
    if (!reserved.ok) return reserved;

    // Giao dịch 2: quyết toán. `false` là dòng đã bị việc dọn chuyển sang quá hạn.
    const settle = async (result: Omit<Settlement, "at">) => {
      const done = await deps.uow.run<boolean, never>(async (tx) =>
        ok(await tx.ai.settle(reserved.value.id, { ...result, at: deps.clock.now() })),
      );
      return done.ok && done.value;
    };
    const failed = async (code: "AI_FAILED" | "AI_TIMEOUT", actualVnd: number, why: string) => {
      await settle({ status: "failed", actualVnd, errorCode: why });
      return err({ code });
    };

    const cancelled = () =>
      deps.uow.run<boolean, never>(async (tx) => {
        await tx.ai.lock();
        const before = await tx.ai.cancels(reserved.value.userId, calendar.day);
        const done = await tx.ai.settle(reserved.value.id, {
          status: "failed",
          // Không biết hãng tính bao nhiêu: ghi theo mức đã giữ.
          actualVnd: tool.maxCostVnd,
          errorCode: before < FREE_CANCELS_PER_DAY ? "cancelled" : "cancelled_charged",
          at: deps.clock.now(),
        });
        return ok(done);
      });

    let answer: Awaited<ReturnType<typeof call>>;
    try {
      answer = await call(deps.provider, tool, parsed.data, cancel);
    } catch (error) {
      if (error instanceof AiProviderError) return failed("AI_FAILED", error.costVnd, "provider");
      // Ngắt giữa chừng thì không biết hãng tính bao nhiêu: ghi theo mức đã giữ.
      const name = (error as { name?: string }).name;
      if (name === "TimeoutError") return failed("AI_TIMEOUT", tool.maxCostVnd, "timeout");
      if (cancel?.aborted) {
        await cancelled();
        return err({ code: "AI_FAILED" });
      }
      return failed("AI_FAILED", tool.maxCostVnd, "unknown");
    }
    const output = tool.output.safeParse(answer.output);
    if (!output.success) return failed("AI_FAILED", answer.costVnd, "bad_format");
    if (tool.check?.(parsed.data, output.data).length) {
      return failed("AI_FAILED", answer.costVnd, "bad_content");
    }
    const kept = await settle({
      status: "succeeded",
      actualVnd: answer.costVnd,
      model: answer.model,
    });
    if (!kept) return err({ code: "AI_TIMEOUT" });
    return ok({ output: output.data, creditsLeft: reserved.value.left });
  };
