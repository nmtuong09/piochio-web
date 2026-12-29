"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";
import { LoginLink } from "@/ui/login-link";
import { Button } from "../../ui/button";
import { Dialog } from "../../ui/dialog";
import { showToast } from "../../ui/toast";
import { CreditBox } from "./credit-box";
import { useShell } from "./shell-context";
import { ToolNotices } from "./tool-notices";

export function ToolFormView<V extends FieldValues>({
  children,
}: {
  children: (form: UseFormReturn<V>) => ReactNode;
}) {
  const { tool, form, run, isGuest, clearDraft } = useShell();
  const [askLogin, setAskLogin] = useState(false);
  const { state, credits } = run;
  if (state.step === "running" || state.step === "result") return null;
  const blocked = state.step === "blocked";
  const submit = form.handleSubmit((values) => (isGuest ? setAskLogin(true) : run.submit(values)));
  const writeMyself = async () => {
    const { blank } = tool;
    if (!blank) return;
    if (isGuest) return setAskLogin(true);
    if (await form.trigger(blank.fields, { shouldFocus: true })) {
      run.open(blank.make(form.getValues()));
    }
  };

  return (
    <div className="gan">
      <div>
        <h1 tabIndex={-1}>{tool.title}</h1>
        <p className="phu" style={{ margin: "10px 0 22px" }}>
          {tool.intro}
        </p>
        <ToolNotices state={state} />
        <form noValidate onSubmit={submit}>
          {children(form as unknown as UseFormReturn<V>)}
          <div className="hang">
            <Button type="submit" size="large" disabled={blocked}>
              {tool.submitLabel}
            </Button>
            {tool.blank && (
              <Button variant="outline" size="large" onClick={writeMyself}>
                Tự soạn, không tốn lượt
              </Button>
            )}
            <Button
              variant="text"
              onClick={() => {
                clearDraft();
                showToast("Đã xóa nháp");
              }}
            >
              Xóa nháp
            </Button>
          </div>
          <p className="phu nho" style={{ marginTop: 12 }}>
            {!blocked && credits && `Dùng 1 lượt, còn ${credits.left} lượt. `}Bản nháp chỉ lưu trên
            máy này. Dùng máy chung thì nhớ đăng xuất.
          </p>
        </form>
        {tool.save && !isGuest && (
          <p style={{ marginTop: 16 }}>
            <Link href="/bai-cua-toi">Mở bài đã lưu</Link>
          </p>
        )}
      </div>
      {isGuest ? (
        <div className="luot">
          <p>{tool.guest.text}</p>
        </div>
      ) : (
        credits && (
          <CreditBox credits={credits.left} total={credits.total} resetAt={credits.resetAt} />
        )
      )}
      <Dialog open={askLogin} onClose={() => setAskLogin(false)} title={tool.guest.title}>
        <p>Thầy cô đăng nhập bằng tài khoản Google, xong sẽ quay lại đúng trang này.</p>
        <div className="hang">
          <LoginLink />
          <Button variant="outline" onClick={() => setAskLogin(false)}>
            Để sau
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
