import Link from "next/link";
import { Logo } from "@/art/icon";
import { HeaderAccount } from "@/ui/header-account";
import { MainNav } from "@/ui/main-nav";
import type { Viewer } from "@/ui/viewer";

export function Header({
  viewer,
  showAiTools,
  aiPaths = [],
}: {
  viewer: Viewer;
  showAiTools: boolean;
  aiPaths?: string[];
}) {
  return (
    <header className="dau">
      <div className="w">
        <Link href="/" className="logo">
          <Logo />
          Piochio
        </Link>
        <MainNav showAiTools={showAiTools} aiPaths={aiPaths} />
        <HeaderAccount viewer={viewer} />
      </div>
    </header>
  );
}
