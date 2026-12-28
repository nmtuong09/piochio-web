import { listPublicPaths } from "@piochio/adapters";
import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { server } from "@/server/context";

const PAGES = ["/", "/cho", "/cong-cu", "/game-livestream", "/blog", "/gui-nhu-cau", "/gioi-thieu"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Đọc database lúc có người hỏi, để mục vừa ẩn không còn trong sơ đồ.
  await connection();
  const { db, env } = server();
  const url = (path: string) => new URL(path, env.APP_ORIGIN).href;
  return [
    ...PAGES.map((path) => ({ url: url(path) })),
    ...(await listPublicPaths(db)).map(({ path, updatedAt }) => ({
      url: url(path),
      lastModified: updatedAt,
    })),
  ];
}
