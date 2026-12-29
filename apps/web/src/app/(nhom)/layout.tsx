import { countOpenReports, countUnseenNeeds } from "@piochio/adapters";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getActor, getViewer } from "@/app/viewer";
import { readPublicEnv } from "@/env";
import { KeepSession, SignUpTracker } from "@/features/account/session-effects";
import { TermsBanner } from "@/features/account/terms-banner";
import { TeamNav } from "@/features/team/team-nav";
import { server } from "@/server/context";
import { Footer } from "@/ui/footer";
import { Header } from "@/ui/header";
import { Wrap } from "@/ui/layout";
import { Toaster } from "@/ui/toast";
import "@/styles/nhom.css";

/** Khu của nhóm. Người không phải thành viên nhận 404, không phải trang báo thiếu quyền. */
export default async function TeamLayout({ children }: { children: ReactNode }) {
  const viewer = await getViewer();
  if (viewer.kind !== "member") notFound();
  const actor = await getActor();
  const { CONTACT_EMAIL } = readPublicEnv();
  return (
    <>
      <a
        href="#noi-dung"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-30 focus:rounded-control focus:bg-white focus:px-4 focus:py-2"
      >
        Tới nội dung chính
      </a>
      <Header viewer={viewer} showAiTools />
      <main id="noi-dung">
        {viewer.needsTerms && <TermsBanner />}
        <Wrap>
          <div className="nh">
            <TeamNav
              unseenNeeds={await countUnseenNeeds(server().db)}
              openReports={await countOpenReports(server().db)}
              isAdmin={actor.kind === "member" && Boolean(actor.isAdmin)}
            />
            <div>{children}</div>
          </div>
        </Wrap>
      </main>
      <Footer contactEmail={CONTACT_EMAIL} showTeamLink={false} />
      <Toaster />
      <KeepSession />
      <SignUpTracker />
    </>
  );
}
