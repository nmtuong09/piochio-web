import Link from "next/link";
import { LinkButton } from "@/ui/button";
import { LoginLink } from "@/ui/login-link";
import type { Viewer } from "@/ui/viewer";

export function HeaderAccount({ viewer }: { viewer: Viewer }) {
  if (viewer.kind === "teacher") {
    const initial = viewer.name.trim().split(/\s+/).at(-1)?.charAt(0).toLocaleUpperCase("vi");
    return (
      <>
        <Link href="/tai-khoan" className="lien">
          Còn {viewer.creditsLeft} lượt AI
        </Link>
        <Link href="/tai-khoan" className="ava" aria-label={`Tài khoản của ${viewer.name}`}>
          {initial}
        </Link>
      </>
    );
  }
  if (viewer.kind === "guest") return <LoginLink variant="outline" />;
  return (
    <LinkButton href="/nhom" variant="outline">
      Khu của nhóm
    </LinkButton>
  );
}
