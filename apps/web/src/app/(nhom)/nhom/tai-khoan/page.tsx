import { ACCOUNT_LIMIT, listAccounts, listIdleMembers } from "@piochio/adapters";
import { aiCalendar, vnDay } from "@piochio/core";
import type { Metadata } from "next";
import { requireAdmin } from "@/app/viewer";
import { AccountTable } from "@/features/team/account-table";
import { formatDate } from "@/mock";
import { server } from "@/server/context";

export const metadata: Metadata = { title: "Tài khoản trên trang" };

// Khung khu nhóm đọc cookie, chấp nhận chờ server.
export const instant = false;

export default async function AccountsPage() {
  await requireAdmin();
  const { db, clock } = server();
  const [rows, idle] = await Promise.all([
    listAccounts(db, aiCalendar(clock.now()).weekStart),
    listIdleMembers(db),
  ]);
  return (
    <AccountTable
      accounts={rows.map((row) => ({
        id: row.id,
        name: row.memberName ?? row.name,
        email: row.email,
        role: row.isAdmin
          ? "admin"
          : row.memberName
            ? "member"
            : row.confirmedAt
              ? "teacher"
              : "unconfirmed",
        joined: formatDate(vnDay(row.createdAt)),
        aiUsed: row.aiUsed,
        films: row.films,
      }))}
      idleMembers={idle}
      truncated={rows.length === ACCOUNT_LIMIT}
    />
  );
}
