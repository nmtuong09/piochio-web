import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { server } from "@/server/context";

export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/nhom", "/tai-khoan", "/api/", "/dev/", "/xem-lai/"],
    },
    sitemap: new URL("/sitemap.xml", server().env.APP_ORIGIN).href,
  };
}
