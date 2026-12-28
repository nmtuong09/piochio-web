"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { type LoginInput, loginSchema } from "@piochio/contracts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/ui/button";
import { showToast } from "@/ui/toast";

export function LoginForm({ signIn }: { signIn: (input: LoginInput) => Promise<boolean> }) {
  const router = useRouter();
  const [closed, setClosed] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });
  const send = async (input: LoginInput) => {
    if (!(await signIn(input))) return setClosed(true);
    showToast("Đã đăng nhập");
    router.push("/cho");
  };
  const message = closed
    ? "Trang chưa mở đăng nhập cho thầy cô. Mọi ứng dụng và học liệu hiện dùng được không cần tài khoản."
    : (errors.consent || errors.teacher) && "Lần đầu đăng nhập, thầy cô đánh dấu cả hai ý ở trên.";
  return (
    <form noValidate onSubmit={handleSubmit(send)}>
      <p className="dam">Lần đầu đăng nhập, thầy cô xác nhận hai ý:</p>
      <label className="tich">
        <input type="checkbox" aria-invalid={Boolean(errors.consent)} {...register("consent")} />
        <span>
          Tôi đồng ý với <Link href="/dieu-khoan">Điều khoản</Link> và đã đọc trang{" "}
          <Link href="/du-lieu-ca-nhan">Dữ liệu cá nhân</Link>.
        </span>
      </label>
      <label className="tich">
        <input type="checkbox" aria-invalid={Boolean(errors.teacher)} {...register("teacher")} />
        <span>Tôi từ 18 tuổi trở lên và là giáo viên.</span>
      </label>
      <p className="phu nho" style={{ marginBottom: 16 }}>
        Đã có tài khoản thì không cần đánh dấu lại.
      </p>
      {message && (
        <p className="loi" role="alert" style={{ marginBottom: 12 }}>
          {message}
        </p>
      )}
      <Button type="submit" size="large" wide aria-busy={isSubmitting}>
        Tiếp tục với Google
      </Button>
    </form>
  );
}
