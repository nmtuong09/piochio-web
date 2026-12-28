import { signPreviewToken } from "@piochio/adapters";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteShell } from "@/app/_shell/site-shell";
import { getViewer } from "@/app/viewer";
import type { Item } from "@/data/types";
import { fakeParam } from "@/dev/fake";
import { ExamTool } from "@/features/ai-tools/exam/exam-tool";
import { LessonTool } from "@/features/ai-tools/lesson/lesson-tool";
import { VideoTool } from "@/features/ai-tools/video/video-tool";
import type { PlayerState } from "@/features/player/player-shell";
import { getExperiments, getItem, getPublishedItems } from "@/server/catalog";
import { server } from "@/server/context";
import { type Frame, Player } from "./player";
import { WorkshopGate } from "./workshop-gate";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const TOOLS = { lesson: LessonTool, exam: ExamTool, video: VideoTool };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await getItem((await params).slug);
  return found?.item.status === "published" ? { title: found.item.title } : {};
}

// Ba trò cùng luyện đếm mà Xưởng game mẫu giới thiệu.
const WORKSHOP = ["cho-ban-an", "goi-ban-len-thuyen", "nhay-tung-o"];

/** File HTML chạy ở APPS_ORIGIN; bản nháp dùng link ký tên hạn 10 phút. */
function frameOf(item: Item, fileId: string | null): Frame | null {
  if (item.launch?.kind === "link") return { kind: "link", src: item.launch.url };
  if (item.launch?.kind !== "file" || !fileId) return null;
  const { env, clock } = server();
  const path =
    item.status === "published"
      ? `/app/${item.id}`
      : `/preview/${signPreviewToken(env.PREVIEW_SECRET, fileId, clock.now())}`;
  return { kind: "file", src: `${env.APPS_ORIGIN}${path}` };
}

export default async function OpenItemPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const query = await searchParams;
  const viewer = await getViewer();
  const found = await getItem(slug);
  if (!found) notFound();
  const { item, fileId } = found;
  const visible = item.status === "published" || viewer.kind === "member";
  if (item.type === "material" || item.status === "hidden" || !visible) notFound();

  const state = { tt: fakeParam(query.tt), b: fakeParam(query.b), giu: fakeParam(query.giu) };
  // Công cụ soạn bài là trang thường, có đầu trang và chân trang; trình chơi thì không.
  if (item.toolKey && item.toolKey !== "game-workshop") {
    const Tool = TOOLS[item.toolKey];
    return (
      <SiteShell>
        <Tool viewer={viewer} state={state} />
      </SiteShell>
    );
  }
  if (item.toolKey === "game-workshop" && viewer.kind === "guest") {
    return (
      <SiteShell>
        <WorkshopGate />
      </SiteShell>
    );
  }
  const experiment = (await getExperiments()).find(
    (one) => one.item === slug && one.slug === query.tn,
  );
  const playable =
    item.toolKey === "game-workshop"
      ? (await getPublishedItems(WORKSHOP)).map((game) => game.slug)
      : [];
  return (
    <main>
      <Player
        item={item}
        experiment={experiment}
        playable={playable}
        frame={frameOf(item, fileId)}
        state={state.tt as PlayerState}
      />
    </main>
  );
}
