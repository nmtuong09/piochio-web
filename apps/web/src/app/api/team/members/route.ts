import { addMember, removeMember } from "@piochio/adapters";
import { newMemberSchema, removeMemberSchema } from "@piochio/contracts";
import { server } from "@/server/context";
import { defineRoute } from "@/server/route";
import { asAdmin } from "@/server/team-admin";

const limit = { key: "team-members", max: 60, total: 300, windowSeconds: 3600 };

export const POST = defineRoute({
  path: "/api/team/members",
  body: newMemberSchema,
  actor: "member",
  rateLimit: limit,
  handler: ({ actor, body }) => {
    const { db, clock } = server();
    return asAdmin(actor, (by) => addMember(db, by, body, clock.now()));
  },
});

export const DELETE = defineRoute({
  path: "/api/team/members",
  body: removeMemberSchema,
  actor: "member",
  rateLimit: limit,
  handler: ({ actor, body }) => {
    const { db, clock } = server();
    return asAdmin(actor, (by) => removeMember(db, by, body.email, clock.now()));
  },
});
