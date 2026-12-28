/** Dạng dữ liệu các màn hình công khai nhận. Máy chủ dựng từ database, không trả nguyên dòng. */
import type {
  Area,
  Grade,
  PostCategory,
  PublishStatus,
  Purpose,
  Subject,
} from "@piochio/contracts";

export type Item = {
  id: string;
  slug: string;
  title: string;
  type: "app" | "material" | "livestream";
  appGroup: "game" | "lab" | "ai_tool" | null;
  toolKey: "lesson" | "exam" | "game-workshop" | "video" | null;
  /** Ứng dụng chạy trong khung được gọi công cụ AI này. */
  frameAiKey?: "demo" | "game-workshop" | undefined;
  art: string;
  images: string[];
  summary: string;
  description: string[];
  grades: Grade[];
  subjects: Subject[];
  areas: Area[];
  purposes: Purpose[];
  useCount: number;
  publishedAt: string;
  status: PublishStatus;
  hasAiContent: boolean;
  callsAi: boolean;
  betaSubject: string | null;
  player: "thuyen" | "hinh" | "quay" | "quiz" | "anh" | null;
  quiz: "ps" | "van" | "anh" | "su" | null;
  photo: string | null;
  file: { kind: string; size: string } | null;
  guide: string | null;
  /** Video hoặc trang hướng dẫn ở ngoài. */
  guideUrl: string | null;
  author: string;
  /** Nguồn và giấy phép khi dùng mã hoặc ảnh của người khác (BR-13). */
  source: string | null;
  launch: { kind: "builtin" } | { kind: "link"; url: string } | { kind: "file" } | null;
};

export type Post = {
  slug: string;
  title: string;
  category: PostCategory;
  art: string;
  publishedAt: string;
  summary: string;
  items: string[];
  hasVideo: boolean;
  hasAiContent: boolean;
  status: PublishStatus;
  body: string[];
};

export type Experiment = {
  id: string;
  slug: string;
  subject: Subject;
  /** Đường dẫn của mục chứa thí nghiệm. */
  item: string;
  itemId: string;
  grades: Grade[];
  isTrial: boolean;
  name: string;
  question: string;
  adjustable: string;
  art: string;
  photo: string | null;
};
