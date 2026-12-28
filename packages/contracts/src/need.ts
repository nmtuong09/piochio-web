/** Biểu mẫu "Gửi nhu cầu". */
import { z } from "zod";
import { AREAS, GRADES, SUBJECTS } from "./taxonomy.ts";

const TOPIC_CODES = [...Object.keys(SUBJECTS), ...Object.keys(AREAS)];

export const needSchema = z.object({
  grade: z.enum(Object.keys(GRADES) as [keyof typeof GRADES], { error: "Chọn một cấp học." }),
  topic: z.string().refine((code) => TOPIC_CODES.includes(code), "Chọn môn hoặc lĩnh vực."),
  description: z.string().trim().min(10, "Kể thêm một chút, ít nhất 10 ký tự.").max(1000),
  email: z
    .string()
    .trim()
    .refine(
      (email) => !email || /^\S+@\S+\.\S+$/.test(email),
      "Email chưa đúng, xem lại giúp nhóm.",
    ),
});

export type NeedInput = z.infer<typeof needSchema>;
