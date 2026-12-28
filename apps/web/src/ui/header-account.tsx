import Link from "next/link";
import { buttonVariants } from "@/ui/button-variants";
import type { Viewer } from "@/ui/viewer";

export function HeaderAccount({ viewer }: { viewer: Viewer }) {
  if (viewer.kind === "teacher") {
    return (
      <>
        <Link
          href="/tai-khoan"
          className="inline-flex min-h-11 items-center text-sm font-semibold text-action underline underline-offset-3 sm:text-base"
        >
          Còn {viewer.creditsLeft} lượt AI
        </Link>
        <Link
          href="/tai-khoan"
          aria-label={`Tài khoản của ${viewer.name}`}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-board font-semibold text-white no-underline"
        >
          {viewer.name.trim().split(/\s+/).at(-1)?.charAt(0).toLocaleUpperCase("vi")}
        </Link>
      </>
    );
  }
  const member = viewer.kind === "member";
  return (
    <Link
      href={member ? "/nhom" : "/dang-nhap"}
      className={`${buttonVariants({ variant: "outline" })} shrink-0 max-sm:px-3 max-sm:text-base`}
    >
      {member ? "Khu của nhóm" : "Đăng nhập"}
    </Link>
  );
}
