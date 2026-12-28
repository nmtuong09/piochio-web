/**
 * Lời giới thiệu từng công cụ AI, theo đúng thứ tự hiện trên trang. Thẻ chỉ hiện khi có mục công cụ
 * đã đăng mang mã đó và công tắc đang bật.
 */
export const aiToolCards = [
  {
    toolKey: "lesson",
    name: "Soạn giáo án",
    input: "Tên bài, môn, lớp",
    output: "File Word theo khung 5512",
    theme: "cs",
  },
  {
    toolKey: "exam",
    name: "Soạn đề",
    input: "Môn, phạm vi, số câu, độ khó",
    output: "Đề, đáp án và file Word",
    theme: "th",
  },
  {
    toolKey: "game-workshop",
    name: "Xưởng game",
    input: "Một câu, ví dụ “Đếm 5 quả táo”",
    output: "Ba trò chơi mở được ngay",
    theme: "mn",
  },
  {
    toolKey: "video",
    name: "Làm phim ngắn",
    input: "Nội dung, kiểu hình, giọng đọc",
    output: "Phim có lời đọc và phụ đề",
    theme: "th",
  },
];
