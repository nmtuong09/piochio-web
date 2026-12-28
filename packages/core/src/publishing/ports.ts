import type { ExperimentLine, PostDoc, PostFormValues } from "@piochio/contracts";
import type { UnitOfWork } from "../shared/unit-of-work.ts";
import type { Draft, StoredItem } from "./domain/draft.ts";

export type ItemPatch = Partial<Draft> & {
  slug?: string;
  status?: StoredItem["status"];
  publishedAt?: Date;
  version: number;
};

export type PublicationTarget = { itemId: string } | { postId: string };

export type StoredPost = {
  id: string;
  slug: string;
  status: StoredItem["status"];
  version: number;
  publishedAt: Date | null;
  body: PostDoc;
};

export type PostPatch = {
  slug?: string;
  title?: string;
  summary?: string;
  category?: PostFormValues["category"];
  body?: PostDoc;
  coverFileId?: string | null;
  hasAiContent?: boolean;
  status?: StoredItem["status"];
  publishedAt?: Date;
  version: number;
};

export type PublishingTx = {
  posts: {
    lock(id: string): Promise<StoredPost | null>;
    slugs(id: string | null): Promise<string[]>;
    insert(post: PostPatch & { slug: string }): Promise<string>;
    update(id: string, patch: PostPatch): Promise<void>;
    /** Lọc còn các mục đang có, giữ thứ tự, bỏ mã trùng. */
    itemIds(ids: string[]): Promise<string[]>;
    setItems(id: string, itemIds: string[]): Promise<void>;
    /** Ảnh chèn trong bài, để việc dọn file không xóa mất. */
    setFiles(id: string, fileIds: string[]): Promise<void>;
    formValues(id: string): Promise<PostFormValues>;
  };
  items: {
    lock(id: string): Promise<StoredItem | null>;
    /** Mọi mục khác, để so tên trùng và đường dẫn. */
    others(id: string | null): Promise<{ title: string; slug: string }[]>;
    insert(draft: Draft & { slug: string }): Promise<string>;
    update(id: string, patch: ItemPatch): Promise<void>;
    setImages(id: string, fileIds: string[]): Promise<void>;
    setExperiments(id: string, lines: ExperimentLine[]): Promise<void>;
    /** Dữ liệu đang lưu, viết lại thành giá trị biểu mẫu để kiểm lúc đăng. */
    formValues(id: string): Promise<import("@piochio/contracts").ItemFormValues>;
  };
  files: { kinds(ids: string[]): Promise<Map<string, string>> };
  members: { names(): Promise<string[]> };
  publications: {
    add(
      entry: PublicationTarget & { publisher: string; reviewer: string; at: Date },
    ): Promise<string>;
    addToken(token: { hash: string; publicationId: string; expiresAt: Date }): Promise<void>;
    /** Link "Tôi chưa xem mục này": khóa dòng, trả mục hoặc bài được gắn. */
    lockToken(hash: string): Promise<{
      publicationId: string;
      itemId: string | null;
      postId: string | null;
      expiresAt: Date;
      usedAt: Date | null;
    } | null>;
    /** Lần đăng này có phải lần mới nhất của mục hoặc bài không. Gọi sau khi khóa mục. */
    isLatest(publicationId: string): Promise<boolean>;
    useToken(hash: string, at: Date): Promise<void>;
  };
  jobs: { reviewNotice(publicationId: string, token: string): Promise<void> };
};

export type PublishingUnitOfWork = UnitOfWork<PublishingTx>;

/** `core` không dùng thư viện mã hóa: nơi gọi đưa vào. */
export type Tokens = { make(): { token: string; hash: string }; hash(token: string): string };
