import type { UnitOfWork } from "../shared/unit-of-work.ts";

export type AccountTx = {
  accounts: {
    idByEmail(email: string): Promise<string | undefined>;
    acceptTerms(userId: string, version: string, at: Date): Promise<void>;
    /** Giữ nguyên ngày xác nhận đầu tiên. */
    confirmTeacher(userId: string, at: Date): Promise<void>;
    /** Xóa người dùng và mọi thứ của họ. Trả các file phim còn phải xóa khỏi kho. */
    delete(userId: string): Promise<{ id: string; key: string }[]>;
    /** Bỏ dòng ghi file, sau khi file đã xóa khỏi kho. */
    forgetFile(id: string): Promise<void>;
  };
};

export type AccountUnitOfWork = UnitOfWork<AccountTx>;
