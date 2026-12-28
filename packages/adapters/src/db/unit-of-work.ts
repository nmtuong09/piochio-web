import type { Result, UnitOfWork } from "@piochio/core";
import type { Db, Tx } from "./client.ts";

class Rollback {
  result: unknown;
  constructor(result: unknown) {
    this.result = result;
  }
}

export function unitOfWork<Repos>(db: Db, repos: (tx: Tx) => Repos): UnitOfWork<Repos> {
  return {
    async run<T, E>(work: (tx: Repos) => Promise<Result<T, E>>): Promise<Result<T, E>> {
      try {
        return await db.transaction(async (tx) => {
          const result = await work(repos(tx));
          if (!result.ok) throw new Rollback(result);
          return result;
        });
      } catch (error) {
        if (error instanceof Rollback) return error.result as Result<T, E>;
        throw error;
      }
    },
  };
}
