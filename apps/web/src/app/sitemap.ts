import { listPublicPaths } from "@piochio/adapters";
import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { hasAiTools } from "@/features/ai-tools/tool-hub";
import { getExperiments, getToolItems } from "@/server/catalog";
import { server } from "@/server/context";
import { offTools } from "@/server/tool-switches";

const PAGES = ["/", "/cho", "/game-livestream", "/blog", "/gui-nhu-cau", "/gioi-thieu"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Đọc database lúc có người hỏi, để mục vừa ẩn không còn trong sơ đồ.
  await connection();
  const { db, env } = server();
  const url = (path: string) => new URL(path, env.APP_ORIGIN).href;
  const [tools, experiments] = await Promise.all([getToolItems(), getExperiments()]);
  // Cùng điều kiện với trang /cong-cu: chưa có gì thì trang đó báo không tìm thấy.
  const pages = hasAiTools(tools) || experiments.length > 0 ? [...PAGES, "/cong-cu"] : PAGES;
  return [
    ...pages.map((path) => ({ url: url(path) })),
    ...(await listPublicPaths(db, offTools())).map(({ path, updatedAt }) => ({
      url: url(path),
      lastModified: updatedAt,
    })),
  ];
}
