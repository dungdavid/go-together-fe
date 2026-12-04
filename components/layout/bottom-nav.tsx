"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { navItems } from "@/components/layout/nav-items";
import { useAuth } from "@/lib/auth-context";
import { useAuthModal } from "@/lib/auth-modal-context";
import { useAddJourneyModal } from "@/lib/add-journey-modal-context";

export function BottomNav() {
  const pathname = usePathname();
  const { isAuthenticated } = useAuth();
  const { openLogin } = useAuthModal();
  const { open: openAddJourney } = useAddJourneyModal();
  const [left, right] = [navItems.slice(0, 2), navItems.slice(2)];

  return (
    <nav className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-card/95 shadow-[0_-2px_8px_rgba(0,0,0,0.06)] backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="relative mx-auto flex h-16 max-w-md items-center justify-between px-4">
        {left.map((item) => (
          <NavLink key={item.href} item={item} pathname={pathname} isAuthenticated={isAuthenticated} onLoginRequired={openLogin} />
        ))}

        <button
          type="button"
          onClick={openAddJourney}
          aria-label="Add"
          className="absolute left-1/2 -top-5 -translate-x-1/2 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm ring-4 ring-background active:scale-95 transition-transform"
        >
          <Plus className="size-6" />
        </button>
        <span className="w-14" aria-hidden />

        {right.map((item) => (
          <NavLink key={item.href} item={item} pathname={pathname} isAuthenticated={isAuthenticated} onLoginRequired={openLogin} />
        ))}
      </div>
    </nav>
  );
}

function NavLink({
  item,
  pathname,
  isAuthenticated,
  onLoginRequired,
}: {
  item: (typeof navItems)[number];
  pathname: string;
  isAuthenticated: boolean;
  onLoginRequired: () => void;
}) {
  const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
  const Icon = item.icon;
  const needsLogin = item.href === "/profile" && !isAuthenticated;

  const className = cn(
    "flex flex-col items-center gap-1 px-3 py-1.5 text-sm font-bold min-w-[48px] min-h-[48px] justify-center",
    isActive ? "text-primary-strong font-bold" : "text-muted-foreground",
  );

  if (needsLogin) {
    return (
      <button type="button" onClick={onLoginRequired} className={className}>
        <Icon className="size-5" />
        {item.label}
      </button>
    );
  }

  return (
    <Link href={item.href} className={className}>
      <Icon className="size-5" />
      {item.label}
    </Link>
  );
}
