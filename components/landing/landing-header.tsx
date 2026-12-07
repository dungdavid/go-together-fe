"use client";

import Link from "next/link";
import { Compass } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuthModal } from "@/lib/auth-modal-context";

export function LandingHeader() {
  const { openLogin, openRegister } = useAuthModal();

  return (
    <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between bg-background/80 px-4 shadow-sm backdrop-blur-xl md:px-8">
      <Link href="/" className="flex items-center gap-2">
        <Compass className="size-6 shrink-0 text-primary" />
        <span className="hidden font-heading text-lg tracking-tight sm:inline">Go Together</span>
      </Link>
      <nav className="hidden items-center gap-6 text-sm font-bold text-muted-foreground md:flex">
        <a href="#kham-pha" className="hover:text-foreground">Khám phá</a>
        <a href="#tinh-nang" className="hover:text-foreground">Tính năng</a>
        <a href="#boarding-pass" className="hover:text-foreground">Boarding Pass</a>
      </nav>
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={openLogin}
          className="hidden text-sm font-bold text-muted-foreground hover:text-foreground sm:inline"
        >
          Đăng nhập
        </button>
        <button
          type="button"
          onClick={openRegister}
          className="whitespace-nowrap rounded-full bg-primary-deep px-4 py-2 text-sm font-bold text-white transition-all hover:brightness-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring/50"
        >
          Bắt đầu
        </button>
        <ThemeToggle />
      </div>
    </header>
  );
}
