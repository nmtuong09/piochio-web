import type { Actor } from "../../shared/actor.ts";
import { err, ok, type Result } from "../../shared/result.ts";
import type { AccountUnitOfWork } from "../ports.ts";

export type DeleteAccountDeps = {
  uow: AccountUnitOfWork;
  files: { delete(key: string): Promise<void> };
};

// FR-TK-03: thành viên nhóm không tự xóa, phải gỡ quyền thành viên trước.
export const deleteAccount =
  ({ uow, files }: DeleteAccountDeps) =>
  async (actor: Actor): Promise<Result<null, { code: "UNAUTHENTICATED" | "FORBIDDEN" }>> => {
    if (actor.kind === "guest") return err({ code: "UNAUTHENTICATED" });
    if (actor.kind === "member") return err({ code: "FORBIDDEN" });
    let films: { id: string; key: string }[] = [];
    const result = await uow.run<null, never>(async (tx) => {
      films = await tx.accounts.delete(actor.userId);
      return ok(null);
    });
    // Xóa file sau khi giao dịch xong, để lỗi giữa chừng không làm mất phim của tài khoản còn đó.
    // Tài khoản đã xóa rồi nên lỗi ở đây không báo hỏng: dòng ghi file còn lại, việc dọn hằng ngày
    // sẽ xóa nốt.
    for (const film of films) {
      try {
        await files.delete(film.key);
        await uow.run<null, never>(async (tx) => {
          await tx.accounts.forgetFile(film.id);
          return ok(null);
        });
      } catch {}
    }
    return result;
  };
