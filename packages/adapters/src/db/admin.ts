/** Khu Quản trị: xem tài khoản và tiền AI. Chỉ đọc, không lấy nội dung thầy cô nhập. */
import { and, asc, count, desc, eq, gte, isNull, lt, notInArray, sql } from "drizzle-orm";
import { spentVnd, takesCredit } from "./ai.ts";
import type { Db } from "./client.ts";
import { aiRequests, members, users, videoJobs } from "./schema/index.ts";

/** Trần số dòng một trang. Quá số này thì cần phân trang ở database. */
export const ACCOUNT_LIMIT = 1000;

export async function listAccounts(db: Db, weekStart: string) {
  const ai = db
    .select({ userId: aiRequests.userId, used: count().as("used") })
    .from(aiRequests)
    .where(and(eq(aiRequests.weekStart, weekStart), takesCredit))
    .groupBy(aiRequests.userId)
    .as("ai");
  const films = db
    .select({ userId: videoJobs.userId, made: count().as("made") })
    .from(videoJobs)
    .where(notInArray(videoJobs.status, ["failed", "cancelled"]))
    .groupBy(videoJobs.userId)
    .as("films");
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      createdAt: users.createdAt,
      confirmedAt: users.teacherConfirmedAt,
      memberName: members.name,
      isAdmin: members.isAdmin,
      aiUsed: sql<number>`coalesce(${ai.used}, 0)`.mapWith(Number),
      films: sql<number>`coalesce(${films.made}, 0)`.mapWith(Number),
    })
    .from(users)
    .leftJoin(members, eq(members.email, users.email))
    .leftJoin(ai, eq(ai.userId, users.id))
    .leftJoin(films, eq(films.userId, users.id))
    .orderBy(desc(users.createdAt), asc(users.email))
    .limit(ACCOUNT_LIMIT);
}

/** Thành viên nhóm chưa đăng nhập lần nào nên chưa có tài khoản. */
export const listIdleMembers = (db: Db) =>
  db
    .select({ name: members.name, email: members.email })
    .from(members)
    .leftJoin(users, eq(users.email, members.email))
    .where(isNull(users.id))
    .orderBy(asc(members.name));

export async function countAccounts(db: Db) {
  const [row] = await db
    .select({
      total: count(),
      members: count(members.email),
      confirmed:
        sql<number>`count(*) filter (where ${members.email} is null and ${users.teacherConfirmedAt} is not null)`.mapWith(
          Number,
        ),
    })
    .from(users)
    .leftJoin(members, eq(members.email, users.email));
  return row ?? { total: 0, members: 0, confirmed: 0 };
}

/** Số tài khoản tạo mỗi tuần (thứ Hai, giờ Việt Nam). Tuần không có ai thì không có dòng. */
export async function signUpsByWeek(db: Db, since: Date) {
  const week = sql<string>`to_char(date_trunc('week', ${users.createdAt} at time zone 'Asia/Ho_Chi_Minh'), 'YYYY-MM-DD')`;
  const rows = await db
    .select({ week, made: count() })
    .from(users)
    .where(gte(users.createdAt, since))
    .groupBy(sql`1`);
  return new Map(rows.map((row) => [row.week, row.made]));
}

/** Tiền AI từ ngày `from` tới trước ngày `to`, tính cả phần đang giữ như lúc xét trần. */
export async function aiSpent(db: Db, from: string, to: string) {
  const [row] = await db
    .select({ total: spentVnd })
    .from(aiRequests)
    .where(and(gte(aiRequests.day, from), lt(aiRequests.day, to)));
  return Number(row?.total ?? 0);
}

/** Đặt hoặc bỏ quyền quản trị. Trả về tên, hoặc `undefined` khi email không phải thành viên. */
export async function setAdmin(db: Db, email: string, isAdmin: boolean) {
  const [row] = await db
    .update(members)
    .set({ isAdmin })
    .where(eq(members.email, email.toLowerCase()))
    .returning({ name: members.name });
  return row?.name;
}
