"use client";

import Link from "next/link";
import { Compass } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuthModal } from "@/lib/auth-modal-context";

export function LandingHeader() {
  const { openLogin, openRegister } = useAuthModal();

  return (
    <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur-xl md:px-8">
      <Link href="/" className="flex items-center gap-2">
        <Compass className="size-6 shrink-0 text-primary" />
        <span className="hidden font-heading text-lg tracking-tight sm:inline">Nhật Ký Xê Dịch</span>
      </Link>
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={openLogin}
          className="hidden text-sm font-medium text-muted-foreground hover:text-foreground sm:inline"
        >
          Đăng nhập
        </button>
        <button
          type="button"
          onClick={openRegister}
          className="whitespace-nowrap rounded-full bg-primary-deep px-4 py-2 text-sm font-medium text-white transition-all hover:brightness-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring/50"
        >
          Bắt đầu
        </button>
        <ThemeToggle />
      </div>
    </header>
  );
}
