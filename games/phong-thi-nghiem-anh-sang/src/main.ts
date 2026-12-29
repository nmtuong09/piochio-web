import { POSTER } from "virtual:data";
import { labGame, runGame } from "@piochio/game-kit";
import { roughLab } from "./rough.ts";
import { starLab } from "./star.ts";

void runGame(labGame([starLab, roughLab]), { poster: POSTER });
