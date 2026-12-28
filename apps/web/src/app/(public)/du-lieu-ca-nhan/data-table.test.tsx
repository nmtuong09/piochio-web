// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { DataTable } from "./data-table";

afterEach(cleanup);

test("FR-TC-02 NFR-05: bảng có đủ từng dòng của sheet Dữ liệu người dùng", () => {
  render(<DataTable />);
  const text = screen.getByRole("table").textContent ?? "";
  for (const row of [
    "Tên, email từ Google",
    "18 tuổi, là giáo viên",
    "điều khoản đã đồng ý",
    "Lượt dùng và lượt AI",
    "Nội dung nhập vào mẫu soạn bài",
    "Bản nháp nằm trên máy",
    "phim",
    "Bình luận, đánh giá, báo cáo",
    "Nhu cầu và email",
    "ai đăng, ai xem lại",
    "công cụ đo",
    "Mã trình duyệt",
  ]) {
    expect(text).toContain(row);
  }
});
