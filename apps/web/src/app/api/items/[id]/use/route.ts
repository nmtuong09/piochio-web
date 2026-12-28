import { usageUnitOfWork } from "@piochio/adapters";
import { recordUse } from "@piochio/core";
import { z } from "zod";
import { server } from "@/server/context";
import { defineRoute } from "@/server/route";

export const POST = defineRoute({
  path: "/api/items/[id]/use",
  params: z.object({ id: z.uuid() }),
  handler: ({ actor, params, browserId }) => {
    const { db, clock } = server();
    return recordUse({ uow: usageUnitOfWork(db), clock })(actor, { itemId: params.id, browserId });
  },
});
