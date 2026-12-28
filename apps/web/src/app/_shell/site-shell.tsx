import type { ReactNode } from "react";
import { getViewer } from "@/app/viewer";
import { readPublicEnv } from "@/env";
import { publishedItems } from "@/mock";
import { Footer } from "@/ui/footer";
import { Header } from "@/ui/header";
import { Toaster } from "@/ui/toast";

// Dữ liệu giả luôn có công cụ AI đã đăng.
const showAiTools = true;
const aiPaths = publishedItems()
  .filter((item) => item.appGroup === "ai_tool" || item.appGroup === "lab")
  .map((item) => `/cho/${item.slug}`);

/** Đầu trang, nội dung, chân trang của khu công khai. */
export async function SiteShell({ children }: { children: ReactNode }) {
  const { CONTACT_EMAIL } = readPublicEnv();
  const viewer = await getViewer();
  return (
    <>
      <a
        href="#noi-dung"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-30 focus:rounded-control focus:bg-white focus:px-4 focus:py-2"
      >
        Tới nội dung chính
      </a>
      <Header viewer={viewer} showAiTools={showAiTools} aiPaths={aiPaths} />
      <main id="noi-dung">{children}</main>
      <Footer contactEmail={CONTACT_EMAIL} showTeamLink={viewer.kind !== "member"} />
      <Toaster />
    </>
  );
}
