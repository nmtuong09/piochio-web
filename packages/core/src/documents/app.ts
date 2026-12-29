/** "Bài của tôi": giáo án và đề đã lưu. Mỗi người chỉ thấy bài của mình. */
import { DOCUMENT_LIMIT, type SavedDocInput } from "@piochio/contracts";
import type { Actor } from "../shared/actor.ts";
import type { Clock } from "../shared/clock.ts";
import { err, ok, type Result } from "../shared/result.ts";
import type { UnitOfWork } from "../shared/unit-of-work.ts";

export type SavedDocument = SavedDocInput & {
  id: string;
  title: string;
  updatedAt: Date;
};

type Person = Exclude<Actor, { kind: "guest" }>;

export type DocumentsUnitOfWork = UnitOfWork<{
  userId(actor: Person): Promise<string | undefined>;
  /** Khóa theo tài khoản tới hết giao dịch rồi đếm, để lưu cùng lúc không vượt trần. */
  lockCount(userId: string): Promise<number>;
  list(userId: string): Promise<Omit<SavedDocument, "content">[]>;
  get(userId: string, id: string): Promise<SavedDocument | undefined>;
  add(userId: string, doc: SavedDocInput & { title: string; at: Date }): Promise<string>;
  update(
    userId: string,
    id: string,
    doc: SavedDocInput & { title: string; at: Date },
  ): Promise<boolean>;
  remove(userId: string, id: string): Promise<boolean>;
}>;

type Failure = { code: "UNAUTHENTICATED" | "NOT_FOUND" | "DOCUMENT_LIMIT" };

const cut = (text: string) => [...text.trim()].slice(0, 200).join("");

export function documentTitle(doc: SavedDocInput): string {
  if (doc.tool === "lesson") return cut(doc.content.title) || "Kế hoạch bài dạy chưa đặt tên";
  if (doc.tool === "preschool") return cut(doc.content.title) || "Hoạt động chưa đặt tên";
  return cut(`${doc.content.heading}: ${doc.content.scope}`.replace(/:\s*$/, ""));
}

export function documents(deps: { uow: DocumentsUnitOfWork; clock: Clock }) {
  /** Chạy việc của chính người gọi; khách hoặc tài khoản đã xóa thì từ chối. */
  const mine = <T>(
    actor: Actor,
    work: (
      tx: Parameters<Parameters<DocumentsUnitOfWork["run"]>[0]>[0],
      userId: string,
    ) => Promise<Result<T, Failure>>,
  ) =>
    deps.uow.run<T, Failure>(async (tx) => {
      const userId = actor.kind === "guest" ? undefined : await tx.userId(actor);
      return userId ? work(tx, userId) : err({ code: "UNAUTHENTICATED" });
    });
  const stamped = (doc: SavedDocInput) => ({
    ...doc,
    title: documentTitle(doc),
    at: deps.clock.now(),
  });
  const missing = err({ code: "NOT_FOUND" as const });

  return {
    list: (actor: Actor) => mine(actor, async (tx, userId) => ok(await tx.list(userId))),
    get: (actor: Actor, id: string) =>
      mine(actor, async (tx, userId) => {
        const found = await tx.get(userId, id);
        return found ? ok(found) : missing;
      }),
    create: (actor: Actor, doc: SavedDocInput) =>
      mine(actor, async (tx, userId) => {
        if ((await tx.lockCount(userId)) >= DOCUMENT_LIMIT) return err({ code: "DOCUMENT_LIMIT" });
        return ok({ id: await tx.add(userId, stamped(doc)) });
      }),
    update: (actor: Actor, id: string, doc: SavedDocInput) =>
      mine(actor, async (tx, userId) =>
        (await tx.update(userId, id, stamped(doc))) ? ok({ id }) : missing,
      ),
    copy: (actor: Actor, id: string) =>
      mine(actor, async (tx, userId) => {
        if ((await tx.lockCount(userId)) >= DOCUMENT_LIMIT) return err({ code: "DOCUMENT_LIMIT" });
        const found = await tx.get(userId, id);
        if (!found) return missing;
        const { id: _, updatedAt: __, title, ...doc } = found;
        const copy = {
          ...(doc as SavedDocInput),
          title: cut(`${title} (bản sao)`),
          at: deps.clock.now(),
        };
        return ok({ id: await tx.add(userId, copy) });
      }),
    remove: (actor: Actor, id: string) =>
      mine(actor, async (tx, userId) => ((await tx.remove(userId, id)) ? ok({}) : missing)),
  };
}
