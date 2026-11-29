"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass } from "lucide-react";
import { TopNav } from "@/components/layout/top-nav";
import { BottomNav } from "@/components/layout/bottom-nav";
import { LandingHeader } from "@/components/landing/landing-header";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/lib/auth-context";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isAuthenticated, isLoading } = useAuth();
  const isLandingVisit = pathname === "/" && !isLoading && !isAuthenticated;

  if (isLandingVisit) {
    return (
      <div className="flex min-h-screen w-full flex-col">
        <LandingHeader />
        <main className="flex-1">{children}</main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
      <TopNav />

      <header className="flex h-14 items-center justify-between border-b border-border px-4 md:hidden">
        <Link href="/" className="flex items-center gap-2">
          <Compass className="size-5 text-primary" />
          <span className="font-heading text-base font-semibold tracking-tight">
            Nhật Ký Xê Dịch
          </span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex-1">{children}</main>

      <BottomNav />
    </div>
  );
}
