import { signPreviewToken } from "@piochio/adapters";
import { canOpenItem } from "@piochio/core";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteShell } from "@/app/_shell/site-shell";
import { getActor, getViewer } from "@/app/viewer";
import type { Item } from "@/data/types";
import { fakeParam } from "@/dev/fake";
import { ExamTool } from "@/features/ai-tools/exam/exam-tool";
import { LessonTool } from "@/features/ai-tools/lesson/lesson-tool";
import { VideoTool } from "@/features/ai-tools/video/video-tool";
import type { PlayerState } from "@/features/player/player-shell";
import { ai } from "@/server/ai";
import {
  getItem,
  getItemExperiments,
  getPublishedItems,
  getSourceMaterials,
} from "@/server/catalog";
import { server } from "@/server/context";
import { documents } from "@/server/documents";
import { video } from "@/server/video";
import { type Frame, Player } from "./player";
import { WorkshopGate } from "./workshop-gate";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const TOOLS = { lesson: LessonTool, exam: ExamTool };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Bài mở lại qua `?bai=`. Bài của người khác hoặc của công cụ khác thì coi như không có. */
async function savedDocument(tool: string, id: string) {
  const found = UUID.test(id) ? await documents().get(await getActor(), id) : undefined;
  if (!found?.ok || found.value.tool !== tool) notFound();
  return { id, content: found.value.content };
}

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
  if (!canOpenItem(item, viewer)) notFound();

  const state = { tt: fakeParam(query.tt), b: fakeParam(query.b), giu: fakeParam(query.giu) };
  // Công cụ soạn bài là trang thường, có đầu trang và chân trang; trình chơi thì không.
  if (item.toolKey === "video") {
    // Mở lại trang thì thấy phim đang làm hoặc phim mới nhất.
    const films = video();
    const owner = await films.userId(await getActor());
    const job = owner ? await films.latest(owner) : undefined;
    return (
      <SiteShell>
        <VideoTool viewer={viewer} job={job ?? null} />
      </SiteShell>
    );
  }
  if (item.toolKey && item.toolKey !== "game-workshop") {
    const Tool = TOOLS[item.toolKey];
    const credits = viewer.kind === "guest" ? undefined : await ai().credits(await getActor());
    const saved =
      typeof query.bai === "string" && viewer.kind !== "guest"
        ? await savedDocument(item.toolKey, query.bai)
        : undefined;
    const materials =
      item.toolKey === "exam" && viewer.kind !== "guest"
        ? await getSourceMaterials(viewer.kind === "member")
        : undefined;
    return (
      <SiteShell>
        <Tool
          materials={materials}
          viewer={viewer}
          state={state}
          credits={credits?.ok ? credits.value : undefined}
          // biome-ignore lint/suspicious/noExplicitAny: đã kiểm đúng công cụ ở trên
          saved={saved as any}
        />
      </SiteShell>
    );
  }
  const playable =
    item.toolKey === "game-workshop"
      ? (await getPublishedItems(WORKSHOP)).map((game) => game.slug)
      : [];
  if (item.toolKey === "game-workshop" && viewer.kind === "guest") {
    return (
      <SiteShell>
        <WorkshopGate game={playable[0]} />
      </SiteShell>
    );
  }
  const experiment = (await getItemExperiments(item.id)).find((one) => one.slug === query.tn);
  return (
    <main>
      <Player
        item={item}
        experiment={experiment}
        playable={playable}
        frame={frameOf(item, fileId)}
        viewer={viewer}
        state={state.tt as PlayerState}
      />
    </main>
  );
}
