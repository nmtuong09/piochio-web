import { POSTER } from "virtual:data";
import { labGame, runGame } from "@piochio/game-kit";
import { beamLab } from "./beam.ts";
import { dropLab } from "./drop.ts";
import { inclineLab } from "./incline.ts";

void runGame(labGame([inclineLab, beamLab, dropLab]), { poster: POSTER });
