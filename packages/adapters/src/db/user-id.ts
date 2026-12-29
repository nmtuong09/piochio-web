import type { Actor } from "@piochio/core";
import { eq } from "drizzle-orm";
import type { Db, Tx } from "./client.ts";
import { users } from "./schema/index.ts";

/** Mã tài khoản của người gọi. Thành viên nhóm nối với tài khoản qua email. */
export async function userIdOf(db: Db | Tx, actor: Actor): Promise<string | undefined> {
  if (actor.kind === "guest") return undefined;
  const [row] = await db
    .select({ id: users.id })
    .from(users)
    .where(
      actor.kind === "teacher"
        ? eq(users.id, actor.userId)
        : eq(users.email, actor.email.toLowerCase()),
    );
  return row?.id;
}
