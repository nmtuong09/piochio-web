/** Lưu, đăng, ẩn một bài (FR-BL-04). Cùng quy tắc xem lại với mục (FR-ND-02). */
import { type PostSave, type PublishRequest, postGaps } from "@piochio/contracts";
import type { Actor } from "../../shared/actor.ts";
import { err, ok, type Result } from "../../shared/result.ts";
import { cleanBody } from "../domain/body.ts";
import { DRAFT_SLUG, freeSlug, hasDraftSlug } from "../domain/draft.ts";
import type { StoredPost } from "../ports.ts";
import {
  incomplete,
  type PublishingDeps,
  type PublishingError,
  recordPublication,
  reviewGaps,
} from "./items.ts";

export type SavedPost = {
  id: string;
  slug: string;
  version: number;
  status: StoredPost["status"];
};

export const savePost =
  (deps: PublishingDeps) =>
  async (
    actor: Actor,
    input: PostSave & { postId: string | null },
  ): Promise<Result<SavedPost, PublishingError>> => {
    if (actor.kind !== "member") return err({ code: "FORBIDDEN" });
    const { values, coverId } = input;
    const { body, fileIds } = cleanBody(values.body);

    return deps.uow.run<SavedPost, PublishingError>(async (tx) => {
      const current = input.postId ? await tx.posts.lock(input.postId) : null;
      if (input.postId && !current) return err({ code: "NOT_FOUND" });
      if (current && current.version !== input.version) return err({ code: "CONFLICT" });

      const published = current?.status === "published";
      // So sau khi lọc cả hai bên, để thứ tự khóa trong JSON không tính là sửa bài.
      const review =
        published && JSON.stringify(cleanBody(current?.body).body) !== JSON.stringify(body);
      const itemIds = await tx.posts.itemIds(values.items);
      const gaps = published
        ? postGaps(
            { ...values, body, rights: true, reviewer: "", items: itemIds },
            { intent: "publish", needsReviewer: false },
          )
        : [];
      if (published && !values.rights) {
        gaps.push({ field: "rights", label: "Xác nhận quyền dùng nội dung" });
      } else if (review) gaps.push(...(await reviewGaps(tx, actor, values)));

      const images = [...fileIds, ...(coverId ? [coverId] : [])];
      const kinds = await tx.files.kinds(images);
      if (images.some((id) => kinds.get(id) !== "image")) {
        gaps.push({ field: "image", label: "Ảnh không còn, chọn lại" });
      }
      if (gaps.length) return incomplete(gaps);

      const patch = {
        title: values.title.trim(),
        summary: values.summary.trim(),
        category: values.category,
        body,
        coverFileId: coverId,
        hasAiContent: values.ai === "1",
      };
      let id: string;
      let slug: string;
      let version = 1;
      if (current) {
        ({ id, slug } = current);
        version = current.version + 1;
        await tx.posts.update(id, { ...patch, version });
      } else {
        slug = `${DRAFT_SLUG}${deps.tokens.make().hash.slice(0, 8)}`;
        id = await tx.posts.insert({ ...patch, slug, version });
      }
      await tx.posts.setItems(id, itemIds);
      await tx.posts.setFiles(id, fileIds);
      if (review) await recordPublication(deps, tx, actor, { postId: id }, values.reviewer);
      return ok({ id, slug, version, status: current?.status ?? "draft" });
    });
  };

export const publishPost =
  (deps: PublishingDeps) =>
  async (
    actor: Actor,
    input: PublishRequest & { postId: string },
  ): Promise<Result<SavedPost, PublishingError>> => {
    if (actor.kind !== "member") return err({ code: "FORBIDDEN" });

    return deps.uow.run<SavedPost, PublishingError>(async (tx) => {
      const post = await tx.posts.lock(input.postId);
      if (!post) return err({ code: "NOT_FOUND" });
      if (post.version !== input.version) return err({ code: "CONFLICT" });

      const stored = await tx.posts.formValues(post.id);
      const gaps = [
        ...postGaps(
          { ...stored, rights: true, reviewer: "" },
          { intent: "publish", needsReviewer: false },
        ),
        ...(await reviewGaps(tx, actor, input)),
      ];
      if (gaps.length) return incomplete(gaps);

      let { slug } = post;
      if (hasDraftSlug(post)) {
        const taken = new Set(await tx.posts.slugs(post.id));
        slug = freeSlug(stored.title, (one) => taken.has(one));
      }
      const version = post.version + 1;
      await tx.posts.update(post.id, {
        slug,
        status: "published",
        publishedAt: post.publishedAt ?? deps.clock.now(),
        version,
      });
      await recordPublication(deps, tx, actor, { postId: post.id }, input.reviewer);
      return ok({ id: post.id, slug, version, status: "published" });
    });
  };

export const hidePost =
  (deps: PublishingDeps) =>
  async (actor: Actor, postId: string): Promise<Result<SavedPost, PublishingError>> => {
    if (actor.kind !== "member") return err({ code: "FORBIDDEN" });
    return deps.uow.run<SavedPost, PublishingError>(async (tx) => {
      const post = await tx.posts.lock(postId);
      if (!post) return err({ code: "NOT_FOUND" });
      if (post.status !== "published") return err({ code: "CONFLICT" });
      const version = post.version + 1;
      await tx.posts.update(post.id, { status: "hidden", version });
      return ok({ id: post.id, slug: post.slug, version, status: "hidden" });
    });
  };
