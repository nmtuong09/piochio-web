"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { SignInResult } from "@/app/(public)/dang-nhap/actions";
import { Button } from "@/ui/button";
import { showToast } from "@/ui/toast";

type LoginValues = { consent: boolean; teacher: boolean };
type SignIn = (input: unknown) => Promise<SignInResult>;

export function LoginForm({
  google,
  dev,
  failed,
}: {
  google: SignIn;
  /** Đăng nhập thử, chỉ có khi `DEV_LOGIN` bật. */
  dev?: SignIn;
  /** Google trả về nhưng không tạo được tài khoản. */
  failed: boolean;
}) {
  const router = useRouter();
  const [problem, setProblem] = useState(
    failed ? "Chưa đăng nhập được. Hiện chỉ thành viên nhóm có tài khoản." : "",
  );
  const {
    register,
    getValues,
    formState: { isSubmitting },
    handleSubmit,
  } = useForm<LoginValues>();
  // Đã có tài khoản thì không cần đánh dấu lại, nên máy chủ mới là nơi kiểm.
  const send = (signIn: SignIn) => async () => {
    setProblem("");
    const result = await signIn(getValues());
    if (!result.ok) return setProblem(result.message);
    if (result.url) return window.location.assign(result.url);
    showToast("Đã đăng nhập");
    router.push("/nhom");
    router.refresh();
  };
  return (
    <form noValidate onSubmit={handleSubmit(send(google))}>
      <p className="dam">Lần đầu đăng nhập, thầy cô xác nhận hai ý:</p>
      <label className="tich">
        <input type="checkbox" {...register("consent")} />
        <span>
          Tôi đồng ý với <Link href="/dieu-khoan">Điều khoản</Link> và đã đọc trang{" "}
          <Link href="/du-lieu-ca-nhan">Dữ liệu cá nhân</Link>.
        </span>
      </label>
      <label className="tich">
        <input type="checkbox" {...register("teacher")} />
        <span>Tôi từ 18 tuổi trở lên và là giáo viên.</span>
      </label>
      <p className="phu nho" style={{ marginBottom: 16 }}>
        Đã có tài khoản thì không cần đánh dấu lại.
      </p>
      {problem && (
        <p className="loi" role="alert" style={{ marginBottom: 12 }}>
          {problem}
        </p>
      )}
      <Button type="submit" size="large" wide aria-busy={isSubmitting}>
        Tiếp tục với Google
      </Button>
      {dev && (
        <p style={{ marginTop: 12 }}>
          <Button type="button" variant="text" onClick={send(dev)}>
            Đăng nhập thử bằng tài khoản mẫu
          </Button>
        </p>
      )}
    </form>
  );
}
