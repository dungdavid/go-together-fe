"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { ChevronRight, Moon, Bell, UserRound, Info, LogOut } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/layout/page-header";
import { useAuth } from "@/lib/auth-context";
import { useAuthModal } from "@/lib/auth-modal-context";

export default function ProfilePage() {
  const { resolvedTheme, setTheme } = useTheme();
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const { openLogin } = useAuthModal();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (mounted && !isLoading && !isAuthenticated) {
      router.replace("/");
      openLogin();
    }
  }, [mounted, isLoading, isAuthenticated, router, openLogin]);

  function handleSignOut() {
    logout();
    router.push("/");
  }

  if (!mounted || isLoading || !user) {
    return (
      <div className="pb-24 md:pb-10">
        <PageHeader title="Hồ sơ" />
      </div>
    );
  }

  return (
    <div className="pb-24 md:pb-10">
      <PageHeader title="Hồ sơ" />

      <div className="mx-auto max-w-2xl px-4 md:px-8">
        <Card className="flex flex-row items-center gap-4 p-5">
          <Avatar className="size-14">
            <AvatarFallback className="bg-primary/10 text-primary font-heading text-lg">
              {user.displayName.slice(0, 1).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-bold">{user.displayName}</p>
            <p className="text-sm text-muted-foreground">@{user.username}</p>
          </div>
        </Card>

        <Card className="mt-6 gap-0 p-0 *:odd:bg-muted/40">
          <SettingsRow icon={Moon} label="Chế độ tối" caption="Đổi giao diện sáng/tối cho toàn ứng dụng">
            <Switch
              checked={resolvedTheme === "dark"}
              onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
            />
          </SettingsRow>
          <SettingsRow icon={Bell} label="Thông báo" caption="Nhắc nhở chuyến đi mới, bình luận và lượt thích" trailing />
          <SettingsRow icon={UserRound} label="Tài khoản" caption="Tên hiển thị, mật khẩu và quyền riêng tư" trailing />
          <SettingsRow icon={Info} label="Giới thiệu Nhật Ký Xê Dịch" caption="Phiên bản ứng dụng và điều khoản sử dụng" trailing />
        </Card>

        <Card className="mt-6 p-0">
          <button
            className="w-full transition-colors hover:bg-destructive/5 active:scale-[0.99]"
            onClick={handleSignOut}
          >
            <SettingsRow icon={LogOut} label="Đăng xuất" destructive trailing />
          </button>
        </Card>
      </div>
    </div>
  );
}

function SettingsRow({
  icon: Icon,
  label,
  caption,
  trailing,
  destructive,
  children,
}: {
  icon: React.ElementType;
  label: string;
  caption?: string;
  trailing?: boolean;
  destructive?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3.5 min-h-[52px]">
      <div className="flex items-center gap-3">
        <Icon className={destructive ? "size-4 text-destructive" : "size-4 text-muted-foreground"} />
        <div className="flex flex-col">
          <span className={destructive ? "text-sm text-destructive" : "text-sm"}>{label}</span>
          {caption && <span className="text-sm text-muted-foreground">{caption}</span>}
        </div>
      </div>
      {children ?? (trailing && <ChevronRight className="size-4 text-muted-foreground" />)}
    </div>
  );
}
