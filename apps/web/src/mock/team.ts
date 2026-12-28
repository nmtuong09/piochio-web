/** Dữ liệu giả của khu nhóm, lấy từ bản mẫu: người trong nhóm, nhu cầu, báo cáo. */
import community from "./community.json";

export const TEAM_MEMBERS = ["Lê Mai [mẫu]", "Trần An [mẫu]", "Phạm Bình [mẫu]"] as const;
export const ME = TEAM_MEMBERS[0];
export const ON_CALL = TEAM_MEMBERS[0];
export const TODAY = "28/12/2026";

/** Bài do người khác đăng; còn lại (và mọi mục) do ME đăng. */
export const POST_AUTHORS: Record<string, string> = {
  "kiem-tra-giao-an-ai": TEAM_MEMBERS[1],
  "gui-link-cho-hoc-sinh": TEAM_MEMBERS[1],
  "bai-dang-soan": TEAM_MEMBERS[1],
};

export type Need = {
  id: number;
  grade: string;
  subject: string;
  text: string;
  email: string;
  date: string;
  seen: boolean;
};

export type Decision = "Đã ẩn" | "Giữ nguyên";
export type Report = {
  id: number;
  target: string;
  href: string;
  reason: string;
  note: string;
  receivedAt: string;
  hours: number;
  decision: Decision | null;
  decisionReason: string;
};

export const needs: Need[] = community.needs.map((need) => ({
  id: need.id,
  grade: need.g,
  subject: need.s,
  text: need.t,
  email: need.e,
  date: need.d,
  seen: Boolean(need.seen),
}));

export const reports: Report[] = community.reports.map((report) => ({
  id: report.id,
  target: report.to,
  href: report.link.replace(/^#/, ""),
  reason: report.ly,
  note: report.t,
  receivedAt: report.d,
  hours: report.gio,
  decision: (report.kq || null) as Decision | null,
  decisionReason: report.lydo ?? "",
}));
