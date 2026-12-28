/** Báo cáo vi phạm và quyết định (FR-DG-02, FR-QT-01, BR-12). */
import { REPORT_LABELS, type ReportCode } from "@piochio/contracts";
import { aiCalendar } from "../../ai/index.ts";
import type { Actor } from "../../shared/actor.ts";
import type { Clock } from "../../shared/clock.ts";
import { err, ok, type Result } from "../../shared/result.ts";
import type { CommunityTx, CommunityUnitOfWork, Target, TargetInfo } from "../ports.ts";

export type ReportDeps = {
  uow: CommunityUnitOfWork;
  clock: Clock;
  teamEmail: string;
  appOrigin: string;
};

export const REPORTS_PER_DAY = 5;
export const DECIDE_WITHIN_HOURS = 48;

const vnMidnight = (day: string) => new Date(`${day}T00:00:00+07:00`);

/** Người trực tuần này, chưa phân công thì không có. */
const onCall = (tx: CommunityTx, now: Date) => tx.duty.email(aiCalendar(now).weekStart);

export const sendReport =
  (deps: ReportDeps) =>
  async (
    actor: Actor,
    target: Target,
    report: { reason: ReportCode; note: string },
  ): Promise<Result<object, { code: "UNAUTHENTICATED" | "NOT_FOUND" | "REPORT_LIMIT" }>> => {
    if (actor.kind === "guest") return err({ code: "UNAUTHENTICATED" });
    return deps.uow.run<object, { code: "UNAUTHENTICATED" | "NOT_FOUND" | "REPORT_LIMIT" }>(
      async (tx) => {
        const userId = await tx.userId(actor);
        if (!userId) return err({ code: "UNAUTHENTICATED" });
        await tx.lockUser(userId);
        const info = await tx.reports.target(target);
        if (!info) return err({ code: "NOT_FOUND" });
        // Báo lại cùng một nội dung chỉ tính một. Nội dung từng bị ẩn mà nay hiện lại thì là chuyện mới.
        const earlier = await tx.reports.earlier(userId, target);
        if (earlier && earlier.decision !== "hidden") return ok({});
        const now = deps.clock.now();
        const today = vnMidnight(aiCalendar(now).day);
        if ((await tx.reports.sentSince(userId, today)) >= REPORTS_PER_DAY) {
          return err({ code: "REPORT_LIMIT" });
        }
        const text = info.text === undefined ? {} : { text: info.text };
        if (earlier) {
          const before = `Lần trước đã ẩn: ${earlier.decisionNote ?? ""}`;
          const note = [report.note, before].filter(Boolean).join("\n").slice(0, 1000);
          await tx.reports.reopen(earlier.id, { ...text, reason: report.reason, note, at: now });
        } else {
          await tx.reports.add({ ...target, ...text, ...report, userId, at: now });
        }
        const urgent = report.reason === "not_for_children" ? "GẤP " : "";
        for (const to of new Set([deps.teamEmail, (await onCall(tx, now)) ?? deps.teamEmail])) {
          await tx.mail({
            to,
            subject: `${urgent}[Piochio] Báo cáo: ${REPORT_LABELS[report.reason]}`,
            text: [
              `${info.label}`,
              `Xem: ${deps.appOrigin}${info.path}`,
              ...(report.note ? [`Ghi thêm: ${report.note}`] : []),
              "",
              `Quyết định trong ${DECIDE_WITHIN_HOURS} giờ: ${deps.appOrigin}/nhom/bao-cao`,
            ].join("\n"),
          });
        }
        return ok({});
      },
    );
  };

export const decideReport =
  (deps: ReportDeps) =>
  async (
    actor: Actor,
    id: string,
    decision: { decision: "hidden" | "kept"; note: string },
  ): Promise<Result<object, { code: "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" }>> => {
    if (actor.kind !== "member") return err({ code: "FORBIDDEN" });
    return deps.uow.run<object, { code: "NOT_FOUND" | "CONFLICT" }>(async (tx) => {
      const report = await tx.reports.lock(id);
      if (!report) return err({ code: "NOT_FOUND" });
      if (report.decided) return err({ code: "CONFLICT" });
      if (decision.decision === "hidden") {
        await tx.reports.hideTarget(
          report.itemId ? { itemId: report.itemId } : { commentId: report.commentId ?? "" },
        );
      }
      await tx.reports.decide(id, { ...decision, by: actor.name, at: deps.clock.now() });
      return ok({});
    });
  };

const reminder = (deps: ReportDeps, to: string, late: TargetInfo & { reason: ReportCode }) => ({
  to,
  subject: `[Piochio] Quá ${DECIDE_WITHIN_HOURS} giờ: ${REPORT_LABELS[late.reason]}`,
  text: `${late.label}\nChưa có quyết định: ${deps.appOrigin}/nhom/bao-cao`,
});

/** Việc chạy mỗi giờ: nhắc một lần cho mỗi báo cáo quá hạn. */
export const remindReports = (deps: ReportDeps) => () =>
  deps.uow.run<number, never>(async (tx) => {
    const now = deps.clock.now();
    const late = await tx.reports.takeLate(
      new Date(now.getTime() - DECIDE_WITHIN_HOURS * 3_600_000),
      now,
    );
    const to = (await onCall(tx, now)) ?? deps.teamEmail;
    for (const report of late) await tx.mail(reminder(deps, to, report));
    return ok(late.length);
  });
