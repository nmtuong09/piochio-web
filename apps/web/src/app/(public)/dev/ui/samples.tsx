"use client";

import { useState } from "react";
import { Button, LinkButton } from "@/ui/button";
import { Dialog } from "@/ui/dialog";
import { Checkbox, Select, TextArea, TextField } from "@/ui/field";
import { ShareButton } from "@/ui/share-button";
import { showToast } from "@/ui/toast";

export function Samples() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <h2>Nút</h2>
      <div className="hang">
        <Button>Chính</Button>
        <Button variant="outline">Viền</Button>
        <Button variant="yellow">Vàng</Button>
        <Button variant="danger">Xóa</Button>
        <Button variant="text">Chữ</Button>
        <Button size="large">Lớn</Button>
        <Button disabled>Đang khóa</Button>
        <LinkButton href="/dev/ui">Liên kết dạng nút</LinkButton>
      </div>
      <h2>Ô nhập</h2>
      <TextField label="Tên" hint="Gợi ý dưới ô" />
      <TextField label="Ô đang lỗi" error="Thầy cô nhập tên nhé." />
      <TextArea label="Nội dung có đếm ký tự" maxLength={200} />
      <Select label="Môn">
        <option>Toán</option>
        <option>Ngữ văn</option>
      </Select>
      <Checkbox>Ô đánh dấu</Checkbox>
      <h2>Hộp thoại, báo ngắn, chia sẻ</h2>
      <div className="hang">
        <Button variant="outline" onClick={() => setOpen(true)}>
          Mở hộp thoại
        </Button>
        <Button variant="outline" onClick={() => showToast("Nhóm đã nhận được. Cảm ơn thầy cô.")}>
          Báo ngắn
        </Button>
        <ShareButton path="/dev/ui" />
      </div>
      <Dialog open={open} onClose={() => setOpen(false)} title="Hộp thoại">
        <p>Esc hoặc nút dưới để đóng.</p>
        <div className="hang">
          <Button onClick={() => setOpen(false)}>Đóng</Button>
        </div>
      </Dialog>
    </>
  );
}
