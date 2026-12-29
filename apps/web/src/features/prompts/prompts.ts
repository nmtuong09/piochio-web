/** Câu lệnh mẫu để dán vào công cụ AI bất kỳ. Chỗ trong ngoặc vuông là chỗ thầy cô điền. */
export const PROMPT_GROUPS: { title: string; prompts: { name: string; text: string }[] }[] = [
  {
    title: "Mầm non",
    prompts: [
      {
        name: "Ý tưởng trò chơi cho một hoạt động",
        text: "Tôi dạy trẻ [độ tuổi] tuổi. Gợi ý 5 trò chơi ngắn cho hoạt động về [chủ đề], lĩnh vực [lĩnh vực phát triển]. Mỗi trò ghi: tên, đồ dùng dễ kiếm, cách chơi trong 3 câu, trẻ học được gì. Không dùng vật nhỏ trẻ có thể nuốt.",
      },
      {
        name: "Truyện ngắn kể cho trẻ",
        text: "Viết một truyện ngắn cho trẻ [độ tuổi] tuổi về [bài học muốn dạy]. Dài khoảng 200 chữ, câu ngắn, có hai nhân vật con vật, có một câu lặp lại để trẻ nói theo. Cuối truyện thêm 3 câu hỏi để trò chuyện với trẻ.",
      },
      {
        name: "Lời nhắn phụ huynh",
        text: "Viết lời nhắn gửi phụ huynh lớp mầm non về [việc cần báo]. Giọng nhẹ nhàng, dưới 120 chữ, nói rõ phụ huynh cần làm gì và trước ngày nào. Không nêu tên trẻ.",
      },
    ],
  },
  {
    title: "Tiểu học",
    prompts: [
      {
        name: "Bài tập phân hóa ba mức",
        text: "Soạn bài tập môn [môn] lớp [lớp] về [nội dung], chia ba mức: cơ bản, khá, nâng cao. Mỗi mức 4 bài, có đáp án riêng ở cuối. Dùng tình huống gần với học sinh Việt Nam.",
      },
      {
        name: "Khởi động đầu tiết",
        text: "Gợi ý 3 hoạt động khởi động 5 phút cho bài [tên bài], môn [môn] lớp [lớp]. Lớp [số học sinh] em, bàn ghế cố định, không cần máy chiếu.",
      },
      {
        name: "Nhận xét học sinh",
        text: "Viết 5 mẫu nhận xét cuối kỳ cho học sinh tiểu học có đặc điểm: [mô tả chung, không ghi tên]. Mỗi mẫu 2 câu: một điểm làm tốt cụ thể và một việc nên tập thêm.",
      },
    ],
  },
  {
    title: "THCS",
    prompts: [
      {
        name: "Giải thích một khái niệm khó",
        text: "Giải thích [khái niệm] môn [môn] cho học sinh lớp [lớp] bằng ví dụ đời thường. Nêu 2 chỗ học sinh hay hiểu sai và cách sửa. Cuối cùng cho 3 câu hỏi kiểm tra nhanh kèm đáp án.",
      },
      {
        name: "Câu hỏi thảo luận nhóm",
        text: "Soạn 4 câu hỏi thảo luận nhóm cho bài [tên bài], môn [môn] lớp [lớp], đi từ nhận biết đến vận dụng. Mỗi câu ghi sản phẩm nhóm phải nộp và thời gian làm.",
      },
      {
        name: "Rà đề trước khi phát",
        text: "Đây là đề kiểm tra: [dán đề]. Hãy tự giải từng câu, chỉ ra câu sai đề, câu có hai đáp án đúng, câu diễn đạt dễ hiểu nhầm. Không sửa đề, chỉ liệt kê vấn đề và lý do.",
      },
    ],
  },
];
