import type { View } from "@piochio/game-kit";
import type { Scene } from "three";

export interface BoatScene {
  view: View;
  setLegs(legs: { own: number; rival: number }): void;
  update(t: number): void;
}
export function buildBoatScene(scene: Scene, reducedMotion: boolean): BoatScene;
