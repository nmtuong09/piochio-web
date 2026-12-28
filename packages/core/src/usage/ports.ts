import type { UnitOfWork } from "../shared/unit-of-work.ts";

export type UsageTx = {
  items: {
    /** Mục đang Đã đăng. */
    isPublished(itemId: string): Promise<boolean>;
    addUse(itemId: string): Promise<void>;
  };
  usage: {
    /** `false` nếu trình duyệt này đã được tính mục này trong ngày. */
    add(event: { itemId: string; browserId: string; day: string }): Promise<boolean>;
    addItemUser(itemId: string, userId: string): Promise<void>;
  };
};

export type UsageUnitOfWork = UnitOfWork<UsageTx>;
