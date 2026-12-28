import { gradeTheme } from "@piochio/contracts";
import { UsedMarker } from "@/features/catalog/used-marker";
import { PhotoView } from "@/features/player/photo-view";
import { PlayerShell, type PlayerState } from "@/features/player/player-shell";
import { QuizGame } from "@/features/player/quiz-game";
import { sceneKind } from "@/features/player/scene-kind";
import { ShapeGame } from "@/features/player/shape-game";
import { TellTeam } from "@/features/player/tell-team";
import { WheelGame } from "@/features/player/wheel-game";
import type { Experiment, Item } from "@/mock";
import { quizzes } from "@/mock/quizzes";

function Game({ item, experiment }: { item: Item; experiment?: Experiment }) {
  if (item.player === "hinh") return <ShapeGame art={item.art} />;
  if (item.player === "quay") return <WheelGame art={item.art} />;
  if (item.player === null || item.player === "anh") {
    return <PhotoView item={item} experiment={experiment} />;
  }
  const quiz = item.player === "thuyen" ? "thuyen" : (item.quiz ?? "ps");
  return <QuizGame questions={quizzes[quiz]} kind={sceneKind(item)} art={item.art} />;
}

export function Player({
  item,
  experiment,
  state,
}: {
  item: Item;
  experiment?: Experiment;
  state: PlayerState;
}) {
  const title = experiment?.name ?? item.title;
  return (
    <PlayerShell
      title={title}
      theme={gradeTheme(item.grades)}
      backHref={experiment ? "/cong-cu?phan=tn" : `/cho/${item.slug}`}
      selfHref={`/cho/${item.slug}/mo`}
      state={state}
      report={<TellTeam />}
      errorReport={<TellTeam className="nut vien" />}
    >
      <UsedMarker slug={item.slug} />
      <Game item={item} experiment={experiment} />
    </PlayerShell>
  );
}
