/** Đọc chợ từ database rồi đổi sang dạng màn hình cần. */
import "server-only";
import {
  findItemBySlug,
  findPost,
  listExperiments,
  listItemExperiments,
  listLivestreamItems,
  listMarketFacets,
  listMarketItems,
  listPublishedBySlugs,
  listRelatedItems,
  listSourceMaterials,
  listToolItems,
  type MarketFilter,
} from "@piochio/adapters";
import { vnDay } from "@piochio/core";
import { connection } from "next/server";
import { cache } from "react";
import type { Experiment, Item } from "@/data/types";
import { allExperiments, findItem as findSample } from "@/mock";
import { server } from "./context";
import { isOff, offTools } from "./tool-switches";

type Row = Awaited<ReturnType<typeof listMarketItems>>["rows"][number];

/** Chỉ đọc lúc có người xem, không đọc lúc build. */
async function database() {
  await connection();
  return server().db;
}

function toItem({ imageIds, ...row }: Row): Item {
  const sample = findSample(row.slug);
  // Mục có ảnh tải lên thì dùng ảnh đó; mục mẫu chưa có thì dùng tranh trong code.
  const uploaded = imageIds.map((id) => `/api/files/${id}`);
  return {
    ...row,
    grades: row.grades as Item["grades"],
    subjects: row.subjects as Item["subjects"],
    areas: row.areas as Item["areas"],
    purposes: row.purposes as Item["purposes"],
    toolKey: row.toolKey === "demo" ? null : row.toolKey,
    frameAiKey: row.toolKey === "demo" || row.toolKey === "game-workshop" ? row.toolKey : undefined,
    publishedAt: row.publishedAt ? vnDay(row.publishedAt) : "",
    art: uploaded[0] ?? sample?.art ?? "live",
    images: uploaded.length ? uploaded : (sample?.images ?? []),
    player: sample?.player ?? null,
    quiz: sample?.quiz ?? null,
    photo: uploaded[0] ?? sample?.photo ?? null,
    description: [],
    file: null,
    guide: null,
    guideUrl: null,
    source: null,
    launch: null,
  };
}

const sizeText = (bytes: number) =>
  bytes >= 100_000
    ? `${(bytes / 1_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} MB`
    : `${Math.max(1, Math.round(bytes / 1000))} KB`;

const FILE_KINDS: Record<string, string> = {
  "application/pdf": "PDF",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "DOCX",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "PPTX",
};

export async function getMarket(filter: MarketFilter, page: { current: number; size: number }) {
  const db = await database();
  const [list, facets] = await Promise.all([
    listMarketItems(db, filter, page, offTools()),
    listMarketFacets(db, offTools()),
  ]);
  return { ...list, rows: list.rows.map(toItem), facets };
}

/** Một mục ở mọi trạng thái, kèm file, cách mở và bài hướng dẫn đã đăng. */
export const getItem = cache(async (slug: string) => {
  const row = await findItemBySlug(await database(), slug);
  if (!row || isOff(row)) return null;
  const {
    description,
    guideUrl,
    source,
    launchKind,
    launchUrl,
    fileId,
    fileMime,
    fileSize,
    ...rest
  } = row;
  const { guideSlug, guideTitle, guideStatus, ...card } = rest;
  const link = guideUrl ? URL.parse(guideUrl) : null;
  const ownPost =
    link?.origin === server().env.APP_ORIGIN ? /^\/blog\/([^/]+)$/.exec(link.pathname)?.[1] : null;
  const linked = ownPost ? await findPost(server().db, ownPost) : null;
  const guide = linked
    ? { slug: linked.slug, title: linked.title, status: linked.status }
    : { slug: guideSlug, title: guideTitle, status: guideStatus };
  const item: Item = {
    ...toItem(card),
    description: description.split(/\n{2,}/).filter(Boolean),
    guideUrl: ownPost ? null : guideUrl,
    source,
    file:
      row.type === "material" && fileMime && fileSize
        ? { kind: FILE_KINDS[fileMime] ?? "tải về", size: sizeText(fileSize) }
        : null,
    launch:
      launchKind === "link"
        ? launchUrl
          ? { kind: "link", url: launchUrl }
          : null
        : launchKind
          ? { kind: launchKind }
          : null,
  };
  return {
    item,
    fileId,
    guide:
      guide.slug && guide.title && guide.status === "published"
        ? { slug: guide.slug, title: guide.title }
        : undefined,
  };
});

export async function getRelated(item: Item) {
  return (await listRelatedItems(await database(), item, offTools())).map(toItem);
}

export async function getLivestreamItems() {
  return (await listLivestreamItems(await database())).map(toItem);
}

export async function getPublishedItems(slugs: string[]) {
  const rows = (await listPublishedBySlugs(await database(), slugs, offTools())).map(toItem);
  return slugs.flatMap((slug) => rows.filter((item) => item.slug === slug));
}

export const getToolItems = cache(async () => {
  const db = await database();
  return (await listToolItems(db, offTools())).map(toItem);
});

function toExperiment(row: Awaited<ReturnType<typeof listExperiments>>[number]): Experiment {
  const sample = allExperiments.find((e) => e.item === row.itemSlug && e.name === row.name);
  return {
    id: row.id,
    slug: row.slug,
    subject: row.subject as Experiment["subject"],
    item: row.itemSlug,
    itemId: row.itemId,
    grades: row.grades as Experiment["grades"],
    isTrial: row.betaSubject !== null,
    name: row.name,
    question: row.question,
    adjustable: row.adjustable,
    art: sample?.art ?? "live",
    photo: sample?.photo ?? null,
  };
}

export const getExperiments = cache(async () =>
  (await listExperiments(await database())).map(toExperiment),
);

/** Kể cả khi mục còn nháp; nơi gọi đã kiểm quyền xem mục. */
export const getItemExperiments = async (itemId: string) =>
  (await listItemExperiments(await database(), itemId)).map(toExperiment);

/** Mục Học liệu chọn được ở trang Soạn đề. */
export const getSourceMaterials = async (withDrafts: boolean) =>
  listSourceMaterials(await database(), withDrafts);
