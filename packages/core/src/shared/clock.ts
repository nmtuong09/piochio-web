export type Clock = { now(): Date };

const day = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Ngày theo giờ Việt Nam, dạng 2026-12-28. */
export const vnDay = (at: Date): string => day.format(at);
