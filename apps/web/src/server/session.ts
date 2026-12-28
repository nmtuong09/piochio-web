/** Người đang gọi, từ cookie phiên. Gỡ email khỏi `members` thì yêu cầu kế tiếp mất quyền. */
import "server-only";
import { findMember } from "@piochio/adapters";
import { TERMS_VERSION } from "@piochio/contracts";
import type { Actor } from "@piochio/core";
import { createAuth } from "./auth";
import { server } from "./context";

const holder = globalThis as typeof globalThis & { piochioAuth?: ReturnType<typeof createAuth> };

export function auth() {
  const { db, env } = server();
  holder.piochioAuth ??= createAuth(db, env);
  return holder.piochioAuth;
}

export type Account = {
  id: string;
  name: string;
  email: string;
  confirmed: boolean;
  needsTerms: boolean;
};
export type Session = { actor: Actor; account?: Account };

export async function sessionFromHeaders(headers: Headers): Promise<Session> {
  const { db } = server();
  // Không gia hạn ở đây: trang không ghi được cookie. `KeepSession` lo việc gia hạn.
  const session = await auth().api.getSession({ headers, query: { disableRefresh: true } });
  if (!session) return { actor: { kind: "guest" } };
  const { user } = session;
  const member = await findMember(db, user.email);
  return {
    actor: member ? { kind: "member", ...member } : { kind: "teacher", userId: user.id },
    account: {
      id: user.id,
      name: member?.name ?? user.name,
      email: user.email,
      confirmed: Boolean(user.teacherConfirmedAt),
      needsTerms: user.termsVersion !== TERMS_VERSION,
    },
  };
}

export const actorFromHeaders = async (headers: Headers) =>
  (await sessionFromHeaders(headers)).actor;
