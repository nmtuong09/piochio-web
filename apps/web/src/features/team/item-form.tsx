"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  type Gap,
  type ItemFormValues,
  itemFormSchema,
  itemGaps,
  type SaveIntent,
} from "@piochio/contracts";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { showToast } from "@/ui/toast";
import { GapsContext } from "./form-bits";
import { FormHead } from "./form-head";
import { createItem, hideSaved, publishSaved, updateItem } from "./item-api";
import type { EditedItem, Reviewer } from "./item-data";
import { type Attached, ItemFiles } from "./item-files";
import { ItemInfo } from "./item-info";
import { PublishSection } from "./publish-section";
import { EMPTY_ITEM } from "./records";
import { intentOf, useGaps } from "./use-record-form";

/** Đổi file, link hoặc một trong hai ô về AI của mục đã đăng thì phải chọn lại người xem. */
const sensitive = (v: ItemFormValues, fileId: string | null) =>
  JSON.stringify([v.link, v.ai, v.callsAi, fileId]);

/** `item` là null khi tạo mới. */
export function ItemForm({ item, reviewers }: { item: EditedItem | null; reviewers: Reviewer[] }) {
  const router = useRouter();
  const element = useRef<HTMLFormElement>(null);
  const [result, setResult] = useGaps();
  const none: Attached = { imageIds: [], file: null };
  const loaded: Attached = item ? { imageIds: item.imageIds, file: item.file } : none;
  const [attached, setAttached] = useState<Attached>(loaded);
  // Mục mới được lưu nháp xong mà đăng chưa được thì lần sau sửa đúng bản đó.
  const saved = useRef(item ? { id: item.id, version: item.version } : null);
  const form = useForm<ItemFormValues>({
    resolver: zodResolver(itemFormSchema),
    mode: "onTouched",
    defaultValues: item?.values ?? EMPTY_ITEM,
  });
  const status = item?.status ?? "draft";
  const published = status === "published";

  const show = (gaps: Gap[], intent: SaveIntent) => setResult({ gaps, intent });
  const fail = (message: string, gaps: Gap[], intent: SaveIntent) => {
    show(gaps, intent);
    if (!gaps.length) showToast(message);
  };
  const done = (message: string) => {
    // Trang "tạo mới" được giữ lại khi chuyển trang, nên trả về trống.
    if (!item) {
      form.reset(EMPTY_ITEM);
      setAttached(none);
      saved.current = null;
    }
    router.push("/nhom/muc");
    router.refresh();
    showToast(message);
  };

  const submit = form.handleSubmit(async (values, event) => {
    const intent = intentOf(event);
    const fileId = attached.file?.id ?? null;
    const needsReviewer =
      !published ||
      sensitive(values, fileId) !== sensitive(item?.values ?? EMPTY_ITEM, loaded.file?.id ?? null);
    const gaps = itemGaps(values, {
      intent: published ? "publish" : intent,
      needsReviewer: intent === "publish" && needsReviewer,
      otherTitles: [],
    });
    if (intent === "publish" && !published) {
      if (!attached.imageIds.length && !item) {
        gaps.push({ field: "image", label: "Ít nhất một ảnh minh họa" });
      }
      if (!fileId && !values.link.trim() && !item?.builtin) {
        gaps.push({ field: "launch", label: "File hoặc link ứng dụng" });
      }
    }
    show(gaps, intent);
    if (gaps.length) return;

    const input = { values, imageIds: attached.imageIds, fileId };
    const current = saved.current;
    const stored = current
      ? await updateItem(current.id, { ...input, version: current.version })
      : await createItem(input);
    if (!stored.ok) return fail(stored.message, stored.gaps, intent);
    saved.current = stored.value;
    if (published) return done(needsReviewer ? "Đã lưu. Người xem lại nhận email báo." : "Đã lưu");
    if (intent === "draft") return done("Đã lưu nháp");

    const live = await publishSaved(stored.value.id, {
      version: stored.value.version,
      reviewer: values.reviewer,
      rights: values.rights,
    });
    if (!live.ok) return fail(live.message, live.gaps, intent);
    done("Đã đăng. Người xem lại nhận email báo.");
  });

  const hide = async () => {
    if (!item) return;
    const hidden = await hideSaved(item.id);
    if (!hidden.ok) return showToast(hidden.message);
    done("Đã ẩn khỏi trang");
  };

  return (
    <>
      <FormHead
        list={{ label: "Mục trên chợ", href: "/nhom/muc" }}
        current={item ? item.values.title || "Chưa đặt tên" : "Tạo mục mới"}
        heading={item ? "Sửa mục" : "Tạo mục mới"}
        status={item ? status : undefined}
      />
      <FormProvider {...form}>
        <GapsContext value={result.gaps}>
          <form ref={element} onSubmit={submit} noValidate>
            <ItemInfo />
            <ItemFiles attached={attached} onChange={setAttached} />
            <PublishSection
              form={element}
              status={status}
              intent={result.intent}
              rights={form.register("rights")}
              reviewer={form.register("reviewer")}
              reviewers={reviewers}
              busy={form.formState.isSubmitting}
              preview={item ? `/cho/${item.slug}` : undefined}
              onHide={hide}
            />
          </form>
        </GapsContext>
      </FormProvider>
    </>
  );
}
