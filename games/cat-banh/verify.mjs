// Chơi hết Cắt bánh phân số bằng bàn phím trong khung khóa: node verify.mjs [thư mục ảnh]
import { readFileSync } from "node:fs";
import { playQuiz } from "../../packages/game-kit/verify.mjs";

const { questions } = JSON.parse(readFileSync(new URL("src/questions.json", import.meta.url)));
await playQuiz("cat-banh", questions);
