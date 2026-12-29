import { aiSpent, countAccounts, signUpsByWeek } from "@piochio/adapters";
import { aiCalendar, dailyBudget } from "@piochio/core";
import type { Metadata } from "next";
import { requireAdmin } from "@/app/viewer";
import { Overview } from "@/features/team/overview";
import { formatDate } from "@/mock";
import { aiToolCards } from "@/mock/ai-tools";
import { server } from "@/server/context";
import { offTools } from "@/server/tool-switches";

export const metadata: Metadata = { title: "Tổng quan" };

// Khung khu nhóm đọc cookie, chấp nhận chờ server.
export const instant = false;

const WEEKS = 8;
const WEEK_MS = 7 * 86_400_000;

export default async function OverviewPage() {
  await requireAdmin();
  const { db, env, clock } = server();
  const now = clock.now();
  const calendar = aiCalendar(now);
  const weeks = Array.from(
    { length: WEEKS },
    (_, i) => aiCalendar(new Date(now.getTime() - i * WEEK_MS)).weekStart,
  );
  const [accounts, signUps, today, month] = await Promise.all([
    countAccounts(db),
    signUpsByWeek(db, new Date(`${weeks.at(-1)}T00:00:00+07:00`)),
    aiSpent(db, calendar.day, calendar.nextDay),
    aiSpent(db, calendar.monthStart, calendar.nextMonth),
  ]);
  const off = offTools();
  return (
    <Overview
      accounts={accounts}
      weeks={weeks.map((week) => ({ start: formatDate(week), made: signUps.get(week) ?? 0 }))}
      spending={[
        {
          label: "Hôm nay",
          spent: today,
          cap: dailyBudget(env.AI_MONTHLY_BUDGET_VND, calendar.daysInMonth),
        },
        { label: "Tháng này", spent: month, cap: env.AI_MONTHLY_BUDGET_VND },
      ]}
      tools={aiToolCards.map((tool) => ({
        name: tool.name,
        on: !off.some((key) => key === tool.toolKey),
      }))}
    />
  );
}
