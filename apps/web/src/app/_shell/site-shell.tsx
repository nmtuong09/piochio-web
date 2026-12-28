import { connection } from "next/server";
import type { ReactNode } from "react";
import { getViewer } from "@/app/viewer";
import { readPublicEnv } from "@/env";
import { KeepSession, SignUpTracker } from "@/features/account/session-effects";
import { TermsBanner } from "@/features/account/terms-banner";
import { Analytics } from "@/lib/analytics";
import { getToolItems } from "@/server/catalog";
import { Footer } from "@/ui/footer";
import { Header } from "@/ui/header";
import { Toaster } from "@/ui/toast";

/** Đường dẫn các mục thuộc Công cụ AI. Lỗi database thì đầu trang vẫn hiện. */
async function toolPaths() {
  await connection();
  try {
    return (await getToolItems()).map((item) => `/cho/${item.slug}`);
  } catch {
    return [];
  }
}

/** Đầu trang, nội dung, chân trang của khu công khai. */
export async function SiteShell({ children }: { children: ReactNode }) {
  const { CONTACT_EMAIL, ANALYTICS_ID } = readPublicEnv();
  const viewer = await getViewer();
  const aiPaths = await toolPaths();
  return (
    <>
      <a
        href="#noi-dung"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-30 focus:rounded-control focus:bg-white focus:px-4 focus:py-2"
      >
        Tới nội dung chính
      </a>
      <Header viewer={viewer} showAiTools={aiPaths.length > 0} aiPaths={aiPaths} />
      <main id="noi-dung">
        {viewer.kind !== "guest" && viewer.needsTerms && <TermsBanner />}
        {children}
      </main>
      {viewer.kind !== "guest" && <KeepSession />}
      <SignUpTracker />
      <Footer contactEmail={CONTACT_EMAIL} showTeamLink={viewer.kind !== "member"} />
      <Toaster />
      {ANALYTICS_ID && <Analytics id={ANALYTICS_ID} />}
    </>
  );
}
