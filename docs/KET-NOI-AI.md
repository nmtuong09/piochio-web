# Gọi AI từ ứng dụng chạy trong khung

Dành cho người làm ứng dụng (ví dụ trang tạo game) muốn dùng AI của Piochio. Ứng dụng mẫu chạy được: [ung-dung-thu/ai.html](ung-dung-thu/ai.html).

## Vì sao phải đi qua trang chính

Ứng dụng nằm trong khung cô lập: không có phiên đăng nhập, không gọi mạng được và không được giữ khóa của hãng AI. Ứng dụng chỉ gửi yêu cầu cho trang chính bằng `postMessage`. Trang chính hỏi thầy cô "Dùng 1 lượt AI?", gọi máy chủ, rồi trả kết quả.

## Tin nhắn

Gửi đi:

```js
window.parent.postMessage(
  { type: "piochio:ai", version: 1, requestId: "chuỗi riêng cho mỗi lần", input: {} },
  "*",
);
```

Nhận về:

```js
{ type: "piochio:ai:result", requestId, ok: true, output }
{ type: "piochio:ai:result", requestId, ok: false, code }
```

Chỉ nhận tin khi `event.source === window.parent` và `requestId` đúng lần đang chờ. `requestId` dài tối đa 100 ký tự.

| `code`            | Nghĩa                                                          |
| ----------------- | -------------------------------------------------------------- |
| `CANCELLED`       | Thầy cô bấm Thôi hoặc Hủy; hủy quá 3 lần một ngày thì mất lượt |
| `BUSY`            | Đang có yêu cầu khác chưa xong                                 |
| `UNAUTHENTICATED` | Chưa đăng nhập                                                 |
| `NOT_CONFIRMED`   | Chưa xác nhận là giáo viên                                     |
| `TERMS_OUTDATED`  | Điều khoản đổi, chưa đồng ý lại                                |
| `NO_CREDIT`       | Hết lượt tuần này                                              |
| `BUDGET_REACHED`  | Trang đã chạm trần chi phí                                     |
| `RATE_LIMITED`    | Gửi quá nhiều                                                  |
| `INVALID`         | `input` sai định dạng                                          |
| `AI_FAILED`       | AI lỗi hoặc trả kết quả hỏng; lượt không bị trừ                |
| `AI_TIMEOUT`      | AI quá 60 giây; lượt không bị trừ                              |
| `NOT_FOUND`       | Công cụ đang tắt                                               |

Khung chạy file tải lên chỉ cho chạy script: **gửi biểu mẫu HTML bị chặn**, nên dùng nút `type="button"` và bắt sự kiện bấm.

Đừng đặt thời hạn chờ ngắn: thầy cô còn phải bấm đồng ý, rồi AI có thể chạy tới 60 giây.

## Phía máy chủ

Mỗi khóa ứng dụng có sẵn câu lệnh, định dạng `input`, định dạng `output` và mức tiền tối đa, khai ở `packages/core/src/ai/tools/`. Ứng dụng không gửi được câu lệnh tùy ý.

Thêm một ứng dụng mới cần người code của trang:

1. Thêm một file công cụ trong `packages/core/src/ai/tools/` và đăng ký ở `apps/web/src/server/ai.ts`.
2. Thêm khóa vào `AI_TOOL_KEYS` và vào ràng buộc `items_ai_tool_key_check` (cần migration).
3. Gắn khóa cho mục. **Chưa có chỗ làm việc này trên trang:** biểu mẫu đăng mục đã duyệt chỉ có ô "Có gọi AI khi dùng không", chưa có ô chọn khóa.

## Thử trên máy

```sh
pnpm ai-demo:add      # thêm mục Nháp "Ứng dụng thử gọi AI", không đụng dữ liệu khác
```

Đăng nhập bằng tài khoản nhóm rồi mở `/cho/ung-dung-thu-ai/mo`. Khóa `demo` không chạy ở bản production. AI hiện là giả lập: trả nội dung mẫu sau 2 giây.
