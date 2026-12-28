"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  type PostFormValues,
  type PublishStatus,
  postFormSchema,
  postGaps,
  SELF_REVIEWER,
  titleSlug,
} from "@piochio/contracts";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { ME, TEAM_MEMBERS, TODAY } from "@/mock/team";
import { showToast } from "@/ui/toast";
import { GapsContext } from "./form-bits";
import { FormHead } from "./form-head";
import { PostFields } from "./post-fields";
import { PublishSection } from "./publish-section";
import { EMPTY_POST, type TeamPost } from "./records";
import { draftSlug, freeSlug, hidePost, readTeam, savePost, useTeam } from "./store";
import { useAutosave } from "./use-autosave";
import { intentOf, savedMessage, useGaps, useRecord } from "./use-record-form";

const REVIEWERS = TEAM_MEMBERS.map((name, index) =>
  index ? { value: name, label: name } : { value: SELF_REVIEWER, label: `${name} (chính mình)` },
);

/** `slug` là null khi viết bài mới. */
export function PostForm({ slug }: { slug: string | null }) {
  const router = useRouter();
  const element = useRef<HTMLFormElement>(null);
  const { record, current } = useRecord(useTeam().posts, slug);
  const [result, setResult] = useGaps();
  const [version, setVersion] = useState(0);
  const form = useForm<PostFormValues>({
    resolver: zodResolver(postFormSchema),
    mode: "onTouched",
    defaultValues: record?.values ?? EMPTY_POST,
  });
  const status = record?.status ?? "draft";
  const isNew = slug === null;

  /** Ghi vào kho; trả về slug đã dùng. */
  const store = (values: PostFormValues, next: string, nextStatus: PublishStatus) => {
    const previous = current.current;
    const post: TeamPost = {
      slug: next,
      status: nextStatus,
      by: record?.by ?? ME,
      date: TODAY,
      values: { ...values, reviewer: "" },
    };
    current.current = next;
    savePost(post, previous ?? next);
  };

  const markSaved = useAutosave(
    status === "draft",
    () => form.getValues(),
    (values) => store(values, current.current ?? draftSlug(), "draft"),
  );

  const submit = form.handleSubmit((values, event) => {
    const intent = intentOf(event);
    const previous = current.current;
    const needsReviewer =
      status !== "published" || JSON.stringify(values.body) !== JSON.stringify(record?.values.body);
    const gaps = postGaps(values, { intent, needsReviewer });
    setResult({ gaps, intent });
    if (gaps.length) return;
    const temporary = !previous || previous.startsWith("nhap-");
    const others = readTeam().posts.filter((post) => post.slug !== previous);
    const next =
      intent === "publish" && temporary
        ? freeSlug(titleSlug(values.title), others)
        : (previous ?? draftSlug());
    store(values, next, intent === "publish" ? "published" : "draft");
    const rest = isNew ? EMPTY_POST : { ...values, reviewer: "" };
    // Trang "viết bài" được giữ lại khi chuyển trang, nên trả về trống.
    if (isNew) {
      current.current = null;
      setVersion((old) => old + 1);
    }
    form.reset(rest);
    markSaved(rest);
    router.push("/nhom/bai");
    showToast(savedMessage(intent));
  });

  return (
    <>
      <FormHead
        list={{ label: "Bài blog", href: "/nhom/bai" }}
        current={isNew ? "Viết bài" : record?.values.title || "Chưa đặt tên"}
        heading={isNew ? "Viết bài" : "Sửa bài"}
        status={isNew ? undefined : status}
      >
        {status === "draft" && <span className="phu nho">Tự lưu nháp mỗi 10 giây</span>}
      </FormHead>
      <FormProvider {...form}>
        <GapsContext value={result.gaps}>
          <form ref={element} onSubmit={submit} noValidate>
            <PostFields version={version} />
            <PublishSection
              reviewers={REVIEWERS}
              form={element}
              status={status}
              intent={result.intent}
              rights={form.register("rights")}
              reviewer={form.register("reviewer")}
              preview={isNew || !record ? undefined : `/blog/${record.slug}`}
              onHide={() => {
                if (!record) return;
                hidePost(record.slug);
                router.push("/nhom/bai");
                showToast("Đã ẩn khỏi trang");
              }}
            />
          </form>
        </GapsContext>
      </FormProvider>
    </>
  );
}
