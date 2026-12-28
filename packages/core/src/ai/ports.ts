import type { Actor } from "../shared/actor.ts";
import type { UnitOfWork } from "../shared/unit-of-work.ts";

export type AiUser = { id: string; teacherConfirmed: boolean; termsVersion: string };
export type AiStatus = "reserved" | "succeeded" | "failed" | "expired";

export type Reservation = {
  userId: string;
  idempotencyKey: string;
  toolKey: string;
  weekStart: string;
  day: string;
  reservedVnd: number;
  at: Date;
};

export type Settlement = {
  status: "succeeded" | "failed";
  actualVnd: number;
  model?: string;
  errorCode?: string;
  at: Date;
};

export type AiTx = {
  ai: {
    /** Khóa chung của cả trang, giữ tới hết giao dịch. Phải gọi trước mọi câu đọc. */
    lock(): Promise<void>;
    user(actor: Exclude<Actor, { kind: "guest" }>): Promise<AiUser | undefined>;
    hasKey(userId: string, idempotencyKey: string): Promise<AiStatus | undefined>;
    /** Số lượt đang giữ và đã dùng trong tuần, gồm lần hủy bị tính lượt. */
    creditsUsed(userId: string, weekStart: string): Promise<number>;
    /** Số lần hủy của một ngày. */
    cancels(userId: string, day: string): Promise<number>;
    /** Tiền đang giữ và đã tiêu của cả trang, từ ngày `from` tới trước ngày `to`. */
    spent(from: string, to: string): Promise<number>;
    reserve(row: Reservation): Promise<string>;
    /** Chỉ đổi dòng đang giữ. `false` nghĩa là đã quá hạn, kết quả phải bỏ. */
    settle(id: string, result: Settlement): Promise<boolean>;
  };
};

export type AiUnitOfWork = UnitOfWork<AiTx>;
