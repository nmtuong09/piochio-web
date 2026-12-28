import { gradeTheme } from "@piochio/contracts";
import type { Experiment, Item } from "@/data/types";
import { UsedMarker } from "@/features/catalog/used-marker";
import { FramePlayer } from "@/features/player/frame-player";
import { PhotoView } from "@/features/player/photo-view";
import { PlayerShell, type PlayerState } from "@/features/player/player-shell";
import { QuizGame } from "@/features/player/quiz-game";
import { sceneKind } from "@/features/player/scene-kind";
import { ShapeGame } from "@/features/player/shape-game";
import { WheelGame } from "@/features/player/wheel-game";
import { TellTeam } from "@/lib/tell-team";
import { quizzes } from "@/mock/quizzes";
import type { Viewer } from "@/ui/viewer";

export type Frame = { kind: "file" | "link"; src: string };

type GameProps = { item: Item; experiment?: Experiment; playable: string[] };

/** Game mẫu chạy trong trang, cho tới khi có file riêng ở giai đoạn GA. */
function Game({ item, experiment, playable }: GameProps) {
  if (item.player === "hinh") return <ShapeGame art={item.art} />;
  if (item.player === "quay") return <WheelGame art={item.art} />;
  if (item.player === null || item.player === "anh") {
    return <PhotoView item={item} experiment={experiment} playable={playable} />;
  }
  const quiz = item.player === "thuyen" ? "thuyen" : (item.quiz ?? "ps");
  return <QuizGame questions={quizzes[quiz]} kind={sceneKind(item)} art={item.art} />;
}

export function Player({
  frame,
  state,
  viewer,
  ...game
}: GameProps & { frame: Frame | null; state: PlayerState; viewer: Viewer }) {
  const { item, experiment } = game;
  const title = experiment?.name ?? item.title;
  return (
    <PlayerShell
      title={title}
      theme={gradeTheme(item.grades)}
      backHref={experiment ? "/cong-cu?phan=tn" : `/cho/${item.slug}`}
      selfHref={`/cho/${item.slug}/mo`}
      state={state}
      newTabHref={frame?.kind === "link" ? frame.src : undefined}
      report={<TellTeam itemId={item.id} />}
      errorReport={<TellTeam itemId={item.id} className="nut vien" />}
    >
      <UsedMarker slug={item.slug} />
      {frame ? (
        <FramePlayer
          itemId={item.id}
          {...frame}
          title={title}
          open={experiment?.slug}
          aiKey={item.frameAiKey}
          viewer={viewer}
        />
      ) : (
        <Game {...game} />
      )}
    </PlayerShell>
  );
}
