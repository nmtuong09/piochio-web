import type { Result } from "./result.ts";

/** Một giao dịch. Use case trả `err` hoặc ném lỗi thì mọi thay đổi bị hoàn tác. */
export type UnitOfWork<Tx> = {
  run<T, E>(work: (tx: Tx) => Promise<Result<T, E>>): Promise<Result<T, E>>;
};
