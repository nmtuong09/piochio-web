"use client";

import { type ReactNode, useState } from "react";
import { LinkButton } from "@/ui/button";
import { EmptyState } from "@/ui/empty-state";
import { Wrap } from "@/ui/layout";
import { NeedForm } from "./need-form";

// Bản giả lập giới hạn 3 lần một ngày; G2 kiểm ở máy chủ.
let sentCount = 0;

export function NeedPage({
  state,
  scene,
  contactEmail,
}: {
  state: string | undefined;
  scene: ReactNode;
  contactEmail: string;
}) {
  const [sent, setSent] = useState(state === "xong");
  if (sent) {
    return (
      <Wrap>
        <div className="hep" style={{ paddingTop: 50 }}>
          <EmptyState
            level={1}
            pose="vui"
            title="Nhóm đã nhận được"
            text="Cảm ơn thầy cô. Nếu có để lại email, nhóm sẽ báo khi làm xong thứ thầy cô cần."
          >
            <LinkButton href="/cho">Về chợ</LinkButton>
            <LinkButton href="/gui-nhu-cau" variant="outline" onClick={() => setSent(false)}>
              Gửi thêm
            </LinkButton>
          </EmptyState>
        </div>
      </Wrap>
    );
  }
  const blocked = state === "chan" || sentCount >= 3;
  return (
    <Wrap>
      <div className="haimat">
        <div>
          <div className="dautrang">
            <h1>Thầy cô đang cần gì?</h1>
            <p>Kể thứ chợ chưa có. Mất khoảng một phút, không cần tài khoản.</p>
          </div>
          {blocked ? (
            <div className="bao v" role="alert">
              <p>Hôm nay thầy cô đã gửi 3 lần. Mai gửi tiếp giúp nhóm nhé.</p>
            </div>
          ) : (
            <NeedForm
              contactEmail={contactEmail}
              onSent={() => {
                sentCount += 1;
                setSent(true);
                window.scrollTo(0, 0);
              }}
            />
          )}
        </div>
        <aside style={{ marginTop: 30 }}>
          <h2 style={{ marginBottom: 10 }}>Nhóm đang nghe đây!</h2>
          {scene}
        </aside>
      </div>
    </Wrap>
  );
}
