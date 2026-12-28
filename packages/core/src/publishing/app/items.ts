/** Lưu, đăng, ẩn một mục (FR-ND-01, FR-ND-02). Mọi kiểm tra ở đây, gọi thẳng API cũng bị chặn. */
import {
  type Gap,
  type ItemSave,
  itemGaps,
  type PublishRequest,
  parseExperiments,
  SELF_REVIEWER,
} from "@piochio/contracts";
import type { Actor } from "../../shared/actor.ts";
import type { Clock } from "../../shared/clock.ts";
import { err, ok, type Result } from "../../shared/result.ts";
import {
  assetGaps,
  DRAFT_SLUG,
  freeSlug,
  hasDraftSlug,
  linkGaps,
  needsNewReview,
  type StoredItem,
  toDraft,
} from "../domain/draft.ts";
import type { PublicationTarget, PublishingTx, PublishingUnitOfWork, Tokens } from "../ports.ts";

export type PublishingError =
  { code: "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" } | { code: "INCOMPLETE"; gaps: Gap[] };

export type PublishingDeps = {
  uow: PublishingUnitOfWork;
  clock: Clock;
  tokens: Tokens;
  /** Tên máy của trang chính và của app-host: link ngoài không được trỏ về đây. */
  ownHosts: string[];
  /** Công cụ AI có công tắc đang bật hay không. */
  toolEnabled(toolKey: string): boolean;
};

export type SavedItem = { id: string; slug: string; version: number; status: StoredItem["status"] };

export type Member = Extract<Actor, { kind: "member" }>;

export const incomplete = (gaps: Gap[]) => err({ code: "INCOMPLETE" as const, gaps });
const REVIEW_DAYS = 7;

/** BR-01, BR-03: xác nhận quyền, và một thành viên khác đã xem lại. */
export async function reviewGaps(
  tx: PublishingTx,
  actor: Member,
  { reviewer, rights }: { reviewer: string; rights: boolean },
): Promise<Gap[]> {
  const gaps: Gap[] = [];
  if (!rights) gaps.push({ field: "rights", label: "Xác nhận quyền dùng nội dung" });
  if (!reviewer) gaps.push({ field: "reviewer", label: "Người đã xem lại" });
  else if (reviewer === SELF_REVIEWER || reviewer === actor.name) {
    gaps.push({ field: "reviewer", label: "Người xem lại phải khác người đăng" });
  } else if (!(await tx.members.names()).includes(reviewer)) {
    gaps.push({ field: "reviewer", label: "Người xem lại phải là thành viên nhóm" });
  }
  return gaps;
}

/** Ghi ai đăng, ai xem, rồi đưa email vào hàng đợi trong cùng giao dịch. */
export async function recordPublication(
  deps: PublishingDeps,
  tx: PublishingTx,
  actor: Member,
  target: PublicationTarget,
  reviewer: string,
) {
  const at = deps.clock.now();
  const publicationId = await tx.publications.add({
    ...target,
    publisher: actor.name,
    reviewer,
    at,
  });
  const { token, hash } = deps.tokens.make();
  const expiresAt = new Date(at.getTime() + REVIEW_DAYS * 86_400_000);
  await tx.publications.addToken({ hash, publicationId, expiresAt });
  await tx.jobs.reviewNotice(publicationId, token);
}

export const saveItem =
  (deps: PublishingDeps) =>
  async (
    actor: Actor,
    input: ItemSave & { itemId: string | null },
  ): Promise<Result<SavedItem, PublishingError>> => {
    if (actor.kind !== "member") return err({ code: "FORBIDDEN" });
    const { values, imageIds } = input;

    return deps.uow.run<SavedItem, PublishingError>(async (tx) => {
      const current = input.itemId ? await tx.items.lock(input.itemId) : null;
      if (input.itemId && !current) return err({ code: "NOT_FOUND" });
      if (current && current.version !== input.version) return err({ code: "CONFLICT" });

      const others = await tx.items.others(current?.id ?? null);
      const published = current?.status === "published";
      const draft = toDraft(values, input.fileId, current);
      const gaps = [
        ...itemGaps(values, {
          intent: published ? "publish" : "draft",
          needsReviewer: false,
          otherTitles: others.map((other) => other.title),
        }),
        ...linkGaps(values, input.fileId, deps.ownHosts),
      ];

      const kinds = await tx.files.kinds([...imageIds, ...(draft.fileId ? [draft.fileId] : [])]);
      if (imageIds.some((id) => kinds.get(id) !== "image")) {
        gaps.push({ field: "image", label: "Ảnh minh họa không còn, chọn lại" });
      }
      const wanted = draft.type === "material" ? "document" : "app_html";
      if (draft.fileId && kinds.get(draft.fileId) !== wanted) {
        gaps.push({ field: "launch", label: "File không đúng loại của mục" });
      }

      const review = current !== null && published && needsNewReview(current, draft);
      if (current && published) {
        gaps.push(
          ...assetGaps(draft, {
            imageCount: imageIds.length,
            needsImage: current.imageCount > 0,
            gatewayConfirmed: current.aiGatewayConfirmed,
          }),
        );
        if (!values.rights) {
          gaps.push({ field: "rights", label: "Xác nhận quyền dùng nội dung" });
        } else if (review) gaps.push(...(await reviewGaps(tx, actor, values)));
      }
      if (gaps.length) return incomplete(gaps);

      let id: string;
      let slug: string;
      let version = 1;
      if (current) {
        ({ id, slug } = current);
        version = current.version + 1;
        await tx.items.update(id, { ...draft, version });
      } else {
        slug = `${DRAFT_SLUG}${deps.tokens.make().hash.slice(0, 8)}`;
        id = await tx.items.insert({ ...draft, slug });
      }
      await tx.items.setImages(id, imageIds);
      await tx.items.setExperiments(
        id,
        draft.appGroup === "lab" ? parseExperiments(values.experiments).lines : [],
      );
      if (review) await recordPublication(deps, tx, actor, { itemId: id }, values.reviewer);
      return ok({ id, slug, version, status: current?.status ?? "draft" });
    });
  };

export const publishItem =
  (deps: PublishingDeps) =>
  async (
    actor: Actor,
    input: PublishRequest & { itemId: string },
  ): Promise<Result<SavedItem, PublishingError>> => {
    if (actor.kind !== "member") return err({ code: "FORBIDDEN" });

    return deps.uow.run<SavedItem, PublishingError>(async (tx) => {
      const item = await tx.items.lock(input.itemId);
      if (!item) return err({ code: "NOT_FOUND" });
      if (item.version !== input.version) return err({ code: "CONFLICT" });

      const stored = await tx.items.formValues(item.id);
      const others = await tx.items.others(item.id);
      const draft = toDraft(stored, item.fileId, item);
      const gaps = [
        ...itemGaps(
          { ...stored, rights: true, reviewer: "" },
          {
            intent: "publish",
            needsReviewer: false,
            otherTitles: others.map((other) => other.title),
          },
        ),
        ...assetGaps(draft, {
          imageCount: item.imageCount,
          // Mục từng đăng mà chưa có ảnh tải lên (dữ liệu mẫu) thì được hiện lại.
          needsImage: item.publishedAt === null,
          gatewayConfirmed: item.aiGatewayConfirmed,
        }),
        ...(await reviewGaps(tx, actor, input)),
      ];
      if (draft.toolKey && draft.toolKey !== "demo" && !deps.toolEnabled(draft.toolKey)) {
        gaps.push({ field: "callsAi", label: "Công cụ này đang tắt, chưa đăng được" });
      }
      if (gaps.length) return incomplete(gaps);

      const taken = new Set(others.map((other) => other.slug));
      const slug = hasDraftSlug(item) ? freeSlug(stored.title, (one) => taken.has(one)) : item.slug;
      const version = item.version + 1;
      await tx.items.update(item.id, {
        slug,
        status: "published",
        publishedAt: item.publishedAt ?? deps.clock.now(),
        version,
      });
      await recordPublication(deps, tx, actor, { itemId: item.id }, input.reviewer);
      return ok({ id: item.id, slug, version, status: "published" });
    });
  };

export const hideItem =
  (deps: PublishingDeps) =>
  async (actor: Actor, itemId: string): Promise<Result<SavedItem, PublishingError>> => {
    if (actor.kind !== "member") return err({ code: "FORBIDDEN" });
    return deps.uow.run<SavedItem, PublishingError>(async (tx) => {
      const item = await tx.items.lock(itemId);
      if (!item) return err({ code: "NOT_FOUND" });
      if (item.status !== "published") return err({ code: "CONFLICT" });
      const version = item.version + 1;
      await tx.items.update(item.id, { status: "hidden", version });
      return ok({ id: item.id, slug: item.slug, version, status: "hidden" });
    });
  };

/**
 * Người được chọn bấm "Tôi chưa xem mục này": mục bị ẩn. Link dùng một lần, hạn 7 ngày.
 * Link của lần đăng cũ không ẩn bản mới mà người khác đã xem lại.
 */
export const rejectReview =
  (deps: PublishingDeps) =>
  async (token: string): Promise<Result<{ hidden: boolean }, { code: "NOT_FOUND" }>> =>
    deps.uow.run<{ hidden: boolean }, { code: "NOT_FOUND" }>(async (tx) => {
      const hash = deps.tokens.hash(token);
      const found = await tx.publications.lockToken(hash);
      const now = deps.clock.now();
      if (!found || found.usedAt || found.expiresAt <= now) return err({ code: "NOT_FOUND" });
      await tx.publications.useToken(hash, now);
      if (found.postId) {
        const post = await tx.posts.lock(found.postId);
        if (
          post?.status !== "published" ||
          !(await tx.publications.isLatest(found.publicationId))
        ) {
          return ok({ hidden: false });
        }
        await tx.posts.update(post.id, { status: "hidden", version: post.version + 1 });
        return ok({ hidden: true });
      }
      const item = found.itemId ? await tx.items.lock(found.itemId) : null;
      if (item?.status !== "published" || !(await tx.publications.isLatest(found.publicationId))) {
        return ok({ hidden: false });
      }
      await tx.items.update(item.id, { status: "hidden", version: item.version + 1 });
      return ok({ hidden: true });
    });
