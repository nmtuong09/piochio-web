"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  type Gap,
  type PostFormValues,
  postFormSchema,
  postGaps,
  type SaveIntent,
} from "@piochio/contracts";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { showToast } from "@/ui/toast";
import { GapsContext } from "./form-bits";
import { FormHead } from "./form-head";
import { createPost, hideSavedPost, publishSavedPost, updatePost } from "./item-api";
import type { EditedPost, Reviewer } from "./item-data";
import { type Attachable, PostFields } from "./post-fields";
import { PublishSection } from "./publish-section";
import { EMPTY_POST } from "./records";
import { useAutosave } from "./use-autosave";
import { intentOf, useGaps } from "./use-record-form";

/** `post` là null khi viết bài mới. */
export function PostForm({
  post,
  items,
  reviewers,
}: {
  post: EditedPost | null;
  items: Attachable[];
  reviewers: Reviewer[];
}) {
  const router = useRouter();
  const element = useRef<HTMLFormElement>(null);
  const [result, setResult] = useGaps();
  const [round, setRound] = useState(0);
  const [coverId, setCoverId] = useState(post?.coverId ?? null);
  const saved = useRef(post ? { id: post.id, version: post.version } : null);
  // Lưu tự động và nút bấm xếp hàng, để không tạo hai bài hay tự đụng phiên bản.
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const form = useForm<PostFormValues>({
    resolver: zodResolver(postFormSchema),
    mode: "onTouched",
    defaultValues: post?.values ?? EMPTY_POST,
  });
  const status = post?.status ?? "draft";
  const published = status === "published";

  const save = (values: PostFormValues, cover: string | null) => {
    const next = chain.current.then(async () => {
      const current = saved.current;
      const input = { values, coverId: cover };
      const stored = current
        ? await updatePost(current.id, { ...input, version: current.version })
        : await createPost(input);
      if (stored.ok) saved.current = stored.value;
      return stored;
    });
    chain.current = next;
    return next;
  };

  const markSaved = useAutosave(
    status === "draft",
    () => ({ values: form.getValues(), cover: coverId }),
    async ({ values, cover }) => {
      const stored = await save(values, cover);
      if (stored.ok) return "saved";
      return { message: `Chưa tự lưu được. ${stored.message}`, retry: stored.retry };
    },
  );

  const fail = (message: string, gaps: Gap[], intent: SaveIntent) => {
    setResult({ gaps, intent });
    if (!gaps.length) showToast(message);
  };
  const done = (message: string) => {
    // Trang "viết bài" được giữ lại khi chuyển trang, nên trả về trống.
    if (!post) {
      form.reset(EMPTY_POST);
      setCoverId(null);
      setRound((old) => old + 1);
      markSaved({ values: EMPTY_POST, cover: null });
      saved.current = null;
    }
    router.push("/nhom/bai");
    router.refresh();
    showToast(message);
  };

  const submit = form.handleSubmit(async (values, event) => {
    const intent = intentOf(event);
    const needsReviewer =
      !published || JSON.stringify(values.body) !== JSON.stringify(post?.values.body);
    const gaps = postGaps(values, {
      intent: published ? "publish" : intent,
      needsReviewer: intent === "publish" && needsReviewer,
    });
    setResult({ gaps, intent });
    if (gaps.length) return;

    const stored = await save(values, coverId);
    if (!stored.ok) return fail(stored.message, stored.gaps, intent);
    markSaved({ values, cover: coverId });
    if (published) return done(needsReviewer ? "Đã lưu. Người xem lại nhận email báo." : "Đã lưu");
    if (intent === "draft") return done("Đã lưu nháp");

    const live = await publishSavedPost(stored.value.id, {
      version: stored.value.version,
      reviewer: values.reviewer,
      rights: values.rights,
    });
    if (!live.ok) return fail(live.message, live.gaps, intent);
    saved.current = live.value;
    done("Đã đăng. Người xem lại nhận email báo.");
  });

  const hide = async () => {
    if (!post) return;
    const hidden = await hideSavedPost(post.id);
    if (!hidden.ok) return showToast(hidden.message);
    // Trang được giữ lại khi chuyển đi; thiếu dòng này thì lần lưu sau bị báo "Có người vừa sửa".
    saved.current = hidden.value;
    done("Đã ẩn khỏi trang");
  };

  return (
    <>
      <FormHead
        list={{ label: "Bài blog", href: "/nhom/bai" }}
        current={post ? post.values.title || "Chưa đặt tên" : "Viết bài"}
        heading={post ? "Sửa bài" : "Viết bài"}
        status={post ? status : undefined}
      >
        {status === "draft" && <span className="phu nho">Tự lưu nháp mỗi 10 giây</span>}
      </FormHead>
      <FormProvider {...form}>
        <GapsContext value={result.gaps}>
          <form ref={element} onSubmit={submit} noValidate>
            <PostFields version={round} items={items} coverId={coverId} onCover={setCoverId} />
            <PublishSection
              reviewers={reviewers}
              form={element}
              status={status}
              intent={result.intent}
              rights={form.register("rights")}
              reviewer={form.register("reviewer")}
              busy={form.formState.isSubmitting}
              preview={post ? `/blog/${post.slug}` : undefined}
              onHide={hide}
            />
          </form>
        </GapsContext>
      </FormProvider>
    </>
  );
}
