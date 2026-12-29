/**
 * Thành viên nhóm và lịch trực, sửa trên web. Quyền quản trị không đặt được ở đây (`pnpm admin:set`),
 * nên dòng của quản trị viên cũng không gỡ được ở đây. Mỗi thay đổi ghi một dòng nhật ký.
 */
import { and, asc, desc, eq, gte } from "drizzle-orm";
import type { Db, Tx } from "./client.ts";
import { adminLog, dutyWeeks, members, users } from "./schema/index.ts";

export type TeamProblem = "EMAIL_TAKEN" | "NAME_TAKEN" | "IS_ADMIN" | "NOT_FOUND";

const record = (tx: Tx, byName: string, action: string, at: Date) =>
  tx.insert(adminLog).values({ doneByName: byName, action, at });

export async function listMembers(db: Db) {
  return db
    .select({
      email: members.email,
      name: members.name,
      isAdmin: members.isAdmin,
      userId: users.id,
    })
    .from(members)
    .leftJoin(users, eq(users.email, members.email))
    .orderBy(asc(members.name));
}

export const listDuty = (db: Db, from: string) =>
  db
    .select({ weekStart: dutyWeeks.weekStart, email: dutyWeeks.memberEmail })
    .from(dutyWeeks)
    .where(gte(dutyWeeks.weekStart, from))
    .orderBy(asc(dutyWeeks.weekStart));

export const listAdminLog = (db: Db) =>
  db
    .select({
      id: adminLog.id,
      at: adminLog.at,
      byName: adminLog.doneByName,
      action: adminLog.action,
    })
    .from(adminLog)
    .orderBy(desc(adminLog.at), desc(adminLog.id))
    .limit(50);

export function addMember(
  db: Db,
  by: string,
  member: { email: string; name: string },
  at: Date,
): Promise<TeamProblem | undefined> {
  const email = member.email.trim().toLowerCase();
  const name = member.name.trim();
  return db.transaction(async (tx) => {
    const added = await tx
      .insert(members)
      .values({ email, name, createdAt: at })
      .onConflictDoNothing()
      .returning({ email: members.email });
    if (added.length === 0) {
      const same = await tx.select().from(members).where(eq(members.email, email));
      return same.length ? "EMAIL_TAKEN" : "NAME_TAKEN";
    }
    await record(tx, by, `Thêm thành viên ${name} (${email})`, at);
    return undefined;
  });
}

export function removeMember(
  db: Db,
  by: string,
  email: string,
  at: Date,
): Promise<TeamProblem | undefined> {
  const wanted = email.trim().toLowerCase();
  return db.transaction(async (tx) => {
    const [member] = await tx.select().from(members).where(eq(members.email, wanted)).for("update");
    if (!member) return "NOT_FOUND";
    if (member.isAdmin) return "IS_ADMIN";
    // Lịch trực trỏ tới thành viên nên phải bỏ trước.
    await tx.delete(dutyWeeks).where(eq(dutyWeeks.memberEmail, wanted));
    await tx.delete(members).where(and(eq(members.email, wanted), eq(members.isAdmin, false)));
    await record(tx, by, `Gỡ thành viên ${member.name} (${wanted})`, at);
    return undefined;
  });
}

/** `email` rỗng là bỏ phân công tuần đó. */
export function assignDuty(
  db: Db,
  by: string,
  weekStart: string,
  email: string,
  at: Date,
): Promise<TeamProblem | undefined> {
  return db.transaction(async (tx) => {
    if (!email) {
      await tx.delete(dutyWeeks).where(eq(dutyWeeks.weekStart, weekStart));
      await record(tx, by, `Bỏ người trực tuần ${weekStart}`, at);
      return undefined;
    }
    const [member] = await tx.select().from(members).where(eq(members.email, email.toLowerCase()));
    if (!member) return "NOT_FOUND";
    await tx
      .insert(dutyWeeks)
      .values({ weekStart, memberEmail: member.email })
      .onConflictDoUpdate({ target: dutyWeeks.weekStart, set: { memberEmail: member.email } });
    await record(tx, by, `Phân công ${member.name} trực tuần ${weekStart}`, at);
    return undefined;
  });
}
