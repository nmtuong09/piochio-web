"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { sendAccount } from "@/lib/send-account";
import { Button } from "@/ui/button";
import { Wrap } from "@/ui/layout";

/** Điều khoản đổi phiên bản thì hỏi đồng ý lại. */
export function TermsBanner() {
  const router = useRouter();
  const [agreed, setAgreed] = useState(false);
  const [problem, setProblem] = useState("");
  const [done, setDone] = useState(false);
  if (done) return null;
  const send = async () => {
    if (!agreed) return setProblem("Thầy cô đánh dấu ô đồng ý rồi bấm lại.");
    const failed = await sendAccount("/api/account/consent", { terms: true });
    if (failed) return setProblem(failed);
    setDone(true);
    router.refresh();
  };
  return (
    <Wrap>
      <section className="bao v" aria-label="Đồng ý lại điều khoản" style={{ marginTop: 18 }}>
        <h2 style={{ fontSize: 22 }}>Điều khoản đã thay đổi</h2>
        <label className="tich">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(event) => setAgreed(event.target.checked)}
          />
          <span>
            Tôi đồng ý với <Link href="/dieu-khoan">Điều khoản</Link> mới và đã đọc trang{" "}
            <Link href="/du-lieu-ca-nhan">Dữ liệu cá nhân</Link>.
          </span>
        </label>
        {problem && (
          <p className="loi" role="alert">
            {problem}
          </p>
        )}
        <Button onClick={send}>Đồng ý</Button>
      </section>
    </Wrap>
  );
}
