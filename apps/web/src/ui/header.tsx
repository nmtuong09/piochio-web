import Link from "next/link";
import { Logo } from "@/art/logo";
import { HeaderAccount } from "@/ui/header-account";
import { MainNav } from "@/ui/main-nav";
import type { Viewer } from "@/ui/viewer";

export function Header({ viewer, showAiTools }: { viewer: Viewer; showAiTools: boolean }) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white">
      <div className="page-width relative flex h-[62px] items-center gap-1.5 sm:h-[72px] sm:gap-2">
        <Link
          href="/"
          className="flex items-center gap-1.5 font-display text-[26px] font-extrabold text-action no-underline sm:mr-2 sm:gap-2 sm:text-[30px] md:mr-5 max-sm:flex-1"
        >
          <Logo className="size-8 shrink-0 sm:size-9" />
          Piochio
        </Link>
        <MainNav showAiTools={showAiTools} />
        <HeaderAccount viewer={viewer} />
      </div>
    </header>
  );
}
