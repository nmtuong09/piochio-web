import { listAdminLog, listDuty, listMembers } from "@piochio/adapters";
import { aiCalendar } from "@piochio/core";
import type { Metadata } from "next";
import { requireAdmin } from "@/app/viewer";
import { MemberAdmin } from "@/features/team/member-admin";
import { formatDate } from "@/mock";
import { server } from "@/server/context";

export const metadata: Metadata = { title: "Thành viên nhóm" };

// Khung khu nhóm đọc cookie, chấp nhận chờ server.
export const instant = false;

const WEEKS = 6;
const WEEK_MS = 7 * 86_400_000;
const time = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  dateStyle: "short",
  timeStyle: "short",
});

export default async function MembersPage() {
  await requireAdmin();
  const { db, clock } = server();
  const now = clock.now();
  const weeks = Array.from(
    { length: WEEKS },
    (_, i) => aiCalendar(new Date(now.getTime() + i * WEEK_MS)).weekStart,
  );
  const [members, duty, log] = await Promise.all([
    listMembers(db),
    listDuty(db, weeks[0] ?? ""),
    listAdminLog(db),
  ]);
  const assigned = new Map(duty.map((row) => [row.weekStart, row.email]));
  return (
    <MemberAdmin
      members={members.map(({ userId, ...one }) => ({ ...one, signedIn: userId !== null }))}
      duty={weeks.map((week, i) => ({
        week,
        label: i === 0 ? `Tuần này, từ ${formatDate(week)}` : `Từ ${formatDate(week)}`,
        email: assigned.get(week) ?? "",
      }))}
      log={log.map((row) => ({
        id: row.id,
        at: time.format(row.at),
        by: row.byName,
        action: row.action,
      }))}
    />
  );
}
