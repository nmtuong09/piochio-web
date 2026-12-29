import { POSTER } from "virtual:data";
import { labGame, runGame } from "@piochio/game-kit";
import { differenceLab } from "./difference.ts";
import { squareLab } from "./square.ts";

void runGame(labGame([differenceLab, squareLab]), { poster: POSTER });
