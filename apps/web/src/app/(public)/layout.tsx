import type { ReactNode } from "react";
import { Suspense } from "react";
import { readPublicEnv } from "@/env";
import { Footer } from "@/ui/footer";
import { Header } from "@/ui/header";
import type { Viewer } from "@/ui/viewer";

// Chưa có đăng nhập và dữ liệu: ai cũng là khách, Công cụ AI luôn hiện.
const viewer: Viewer = { kind: "guest" };
const showAiTools = true;

export default function PublicLayout({ children }: { children: ReactNode }) {
  const { CONTACT_EMAIL } = readPublicEnv();
  return (
    <>
      <a
        href="#noi-dung"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-30 focus:rounded-control focus:bg-white focus:px-4 focus:py-2"
      >
        Tới nội dung chính
      </a>
      <Suspense>
        <Header viewer={viewer} showAiTools={showAiTools} />
      </Suspense>
      <main id="noi-dung">{children}</main>
      <Footer contactEmail={CONTACT_EMAIL} showTeamLink={viewer.kind !== "member"} />
    </>
  );
}
