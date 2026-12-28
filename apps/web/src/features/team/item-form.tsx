"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { type ItemFormValues, itemFormSchema, itemGaps, titleSlug } from "@piochio/contracts";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { ME, TODAY } from "@/mock/team";
import { showToast } from "@/ui/toast";
import { GapsContext } from "./form-bits";
import { FormHead } from "./form-head";
import { ItemFiles } from "./item-files";
import { ItemInfo } from "./item-info";
import { PublishSection } from "./publish-section";
import { EMPTY_ITEM } from "./records";
import { draftSlug, freeSlug, hideItem, readTeam, saveItem, useTeam } from "./store";
import { intentOf, savedMessage, useGaps, useRecord } from "./use-record-form";

/** Đổi link hoặc một trong hai ô về AI của mục đã đăng thì phải chọn lại người xem. */
const sensitive = (v: ItemFormValues) => JSON.stringify([v.link, v.ai, v.callsAi]);

/** `slug` là null khi tạo mới. */
export function ItemForm({ slug }: { slug: string | null }) {
  const router = useRouter();
  const element = useRef<HTMLFormElement>(null);
  const { record, current } = useRecord(useTeam().items, slug);
  const [result, setResult] = useGaps();
  const form = useForm<ItemFormValues>({
    resolver: zodResolver(itemFormSchema),
    mode: "onTouched",
    defaultValues: record?.values ?? EMPTY_ITEM,
  });
  const status = record?.status ?? "draft";
  const isNew = slug === null;

  const submit = form.handleSubmit((values, event) => {
    const intent = intentOf(event);
    const previous = current.current;
    const others = readTeam().items.filter((item) => item.slug !== previous);
    const needsReviewer =
      status !== "published" || sensitive(values) !== sensitive(record?.values ?? EMPTY_ITEM);
    const gaps = itemGaps(values, {
      intent,
      needsReviewer,
      otherTitles: others.map((item) => item.values.title),
    });
    setResult({ gaps, intent });
    if (gaps.length) return;
    const temporary = !previous || previous.startsWith("nhap-");
    const next =
      intent === "publish" && temporary
        ? freeSlug(titleSlug(values.title), others)
        : (previous ?? draftSlug());
    current.current = isNew ? null : next;
    saveItem(
      {
        slug: next,
        status: intent === "publish" ? "published" : "draft",
        by: record?.by ?? ME,
        date: TODAY,
        art: record?.art ?? "lop-hoc",
        values: { ...values, reviewer: "" },
      },
      previous ?? next,
    );
    // Trang "tạo mới" được giữ lại khi chuyển trang, nên trả về trống.
    form.reset(isNew ? EMPTY_ITEM : { ...values, reviewer: "" });
    router.push("/nhom/muc");
    showToast(savedMessage(intent));
  });

  return (
    <>
      <FormHead
        list={{ label: "Mục trên chợ", href: "/nhom/muc" }}
        current={isNew ? "Tạo mục mới" : record?.values.title || "Chưa đặt tên"}
        heading={isNew ? "Tạo mục mới" : "Sửa mục"}
        status={isNew ? undefined : status}
      />
      <FormProvider {...form}>
        <GapsContext value={result.gaps}>
          <form ref={element} onSubmit={submit} noValidate>
            <ItemInfo />
            <ItemFiles art={isNew ? undefined : record?.art} />
            <PublishSection
              form={element}
              status={status}
              intent={result.intent}
              rights={form.register("rights")}
              reviewer={form.register("reviewer")}
              preview={isNew || !record ? undefined : `/cho/${record.slug}`}
              onHide={() => {
                if (!record) return;
                hideItem(record.slug);
                router.push("/nhom/muc");
                showToast("Đã ẩn khỏi trang");
              }}
            />
          </form>
        </GapsContext>
      </FormProvider>
    </>
  );
}
