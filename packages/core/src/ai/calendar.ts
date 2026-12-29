/** Tuần, ngày, tháng theo giờ Việt Nam (BR-07). */
import { vnDay } from "../shared/clock.ts";

const DAY_MS = 86_400_000;
const utc = (day: string) => Date.parse(`${day}T00:00:00Z`);
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const addDays = (day: string, days: number) => iso(utc(day) + days * DAY_MS);
/** 0 giờ ngày đó theo giờ Việt Nam. */
const midnight = (day: string) => new Date(`${day}T00:00:00+07:00`);

/** BR-07: trần tháng chia đều theo ngày. */
export const dailyBudget = (monthlyVnd: number, daysInMonth: number) =>
  Math.floor(monthlyVnd / daysInMonth);

export function aiCalendar(now: Date) {
  const day = vnDay(now);
  // getUTCDay: Chủ nhật là 0. Tuần bắt đầu từ thứ Hai.
  const weekStart = addDays(day, -((new Date(utc(day)).getUTCDay() + 6) % 7));
  const [year = 0, month = 0] = day.split("-").map(Number);
  const monthStart = iso(Date.UTC(year, month - 1, 1));
  const nextMonth = iso(Date.UTC(year, month, 1));
  return {
    day,
    nextDay: addDays(day, 1),
    weekStart,
    monthStart,
    nextMonth,
    daysInMonth: (utc(nextMonth) - utc(monthStart)) / DAY_MS,
    dayStartAt: midnight(day),
    weekResetAt: midnight(addDays(weekStart, 7)),
    dayResetAt: midnight(addDays(day, 1)),
    monthResetAt: midnight(nextMonth),
  };
}
