import type { ReportCode } from "@piochio/contracts";
import type { UnitOfWork } from "../shared/unit-of-work.ts";

export type Person = Extract<
  import("../shared/actor.ts").Actor,
  { kind: "teacher" } | { kind: "member" }
>;

export type Comment = {
  id: string;
  postId: string;
  userId: string | null;
  status: "visible" | "hidden" | "deleted";
};

export type Report = {
  id: string;
  itemId: string | null;
  commentId: string | null;
  decided: boolean;
  decision: "hidden" | "kept" | null;
  decisionNote: string | null;
};

export type Target = { itemId: string } | { commentId: string };

/** Nội dung bị báo cáo, để viết email. */
export type TargetInfo = { label: string; path: string };
/** `text`: chữ của bình luận lúc bị báo cáo. */
export type ReportedInfo = TargetInfo & { text?: string };

export type CommunityTx = {
  /** Mã tài khoản của người gọi. */
  userId(actor: Person): Promise<string | undefined>;
  /** Xếp hàng các lần ghi của một tài khoản, để đếm giới hạn cho đúng. */
  lockUser(userId: string): Promise<void>;
  comments: {
    /** `false` là bài không có hoặc không đang đăng. */
    postPublished(postId: string): Promise<boolean>;
    add(row: { postId: string; userId: string; content: string; at: Date }): Promise<string>;
    lock(id: string): Promise<Comment | undefined>;
    save(
      id: string,
      patch: { content?: string; status?: Comment["status"]; updatedAt: Date },
    ): Promise<void>;
  };
  reports: {
    /** Chỉ mục đang đăng, hoặc bình luận đang hiện ở bài đang đăng. */
    target(target: Target): Promise<ReportedInfo | undefined>;
    /** Báo cáo cũ của tài khoản này về nội dung đó, khóa dòng. */
    earlier(userId: string, target: Target): Promise<Report | undefined>;
    sentSince(userId: string, since: Date): Promise<number>;
    add(
      row: Target & { userId: string; text?: string; reason: ReportCode; note: string; at: Date },
    ): Promise<void>;
    /** Mở lại báo cáo đã quyết định: tính như vừa nhận. */
    reopen(
      id: string,
      row: { text?: string; reason: ReportCode; note: string; at: Date },
    ): Promise<void>;
    lock(id: string): Promise<Report | undefined>;
    decide(
      id: string,
      row: { decision: "hidden" | "kept"; note: string; by: string; at: Date },
    ): Promise<void>;
    /** Ẩn nội dung đang hiện. Đã ẩn hoặc đã xóa thì thôi. */
    hideTarget(target: Target): Promise<void>;
    /** Quá hạn, chưa quyết định và chưa nhắc. Đánh dấu đã nhắc luôn. */
    takeLate(before: Date, at: Date): Promise<(TargetInfo & { reason: ReportCode })[]>;
  };
  ratings: {
    published(itemId: string): Promise<boolean>;
    /** Đã dùng thử hoặc tải mục này khi đang đăng nhập (BR-04). */
    used(itemId: string, userId: string): Promise<boolean>;
    save(row: {
      itemId: string;
      userId: string;
      stars: number;
      content: string;
      at: Date;
    }): Promise<void>;
  };
  duty: {
    /** Email người trực của tuần bắt đầu ngày `weekStart`. */
    email(weekStart: string): Promise<string | undefined>;
  };
  mail(email: { to: string; subject: string; text: string }): Promise<void>;
};

export type CommunityUnitOfWork = UnitOfWork<CommunityTx>;
