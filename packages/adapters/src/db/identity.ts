/** Thành viên nhóm là email có trong bảng `members`. Đọc lại ở mỗi yêu cầu. */
import { asc, eq } from "drizzle-orm";
import type { Db } from "./client.ts";
import { accounts, members, sessions, users, verifications } from "./schema/index.ts";

/** Bảng cho Better Auth, theo tên model của thư viện. */
export const authTables = {
  user: users,
  session: sessions,
  account: accounts,
  verification: verifications,
};

export async function findMember(db: Db, email: string) {
  const [row] = await db
    .select({ email: members.email, name: members.name, isAdmin: members.isAdmin })
    .from(members)
    .where(eq(members.email, email.toLowerCase()));
  return row;
}

export const listMembers = (db: Db) =>
  db.select({ email: members.email, name: members.name }).from(members).orderBy(asc(members.name));
