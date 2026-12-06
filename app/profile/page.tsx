"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Camera,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  Moon,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/lib/auth-context";
import { useAuthModal } from "@/lib/auth-modal-context";
import { useAddPartner, usePartners, useRemovePartner, useSearchUsers, writeErrorMessage } from "@/lib/api";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import { passwordStrength } from "@/lib/password";
import { cn } from "@/lib/utils";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

export default function ProfilePage() {
  const { user, token, isAuthenticated, isLoading, logout } = useAuth();
  const { openLogin } = useAuthModal();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/");
      openLogin();
    }
  }, [isLoading, isAuthenticated, router, openLogin]);

  if (isLoading || !user) {
    return <div className="min-h-[60vh]" />;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-8 md:px-8 md:pb-12">
      <header className="mb-8">
        <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
          Chỉnh sửa thông tin người dùng
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Quản lý hồ sơ cá nhân, bảo mật tài khoản và danh sách bạn đồng hành của bạn.
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <PersonalInfoCard />
          <ChangePasswordCard />
          <PreferencesCard onSignOut={() => { logout(); router.push("/"); }} />
        </div>
        <PartnerCard token={token} currentUserId={user.id} />
      </div>
    </div>
  );
}

function PersonalInfoCard() {
  const { user, updateProfile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [displayName, setDisplayName] = useState(user?.displayName ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(user?.dateOfBirth?.slice(0, 10) ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  if (!user) return null;

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error("Ảnh vượt quá 5MB, vui lòng chọn ảnh nhỏ hơn.");
      return;
    }

    setIsUploading(true);
    try {
      const photoUrl = await uploadImageToCloudinary(file);
      await updateProfile({ photoUrl });
      toast.success("Đã cập nhật ảnh đại diện!");
    } catch (err) {
      toast.error(writeErrorMessage(err));
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateProfile({
        displayName: displayName.trim(),
        // The API takes ISO-8601; a cleared field means "leave it unset".
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth).toISOString() : undefined,
      });
      toast.success("Đã lưu thông tin cá nhân!");
    } catch (err) {
      toast.error(writeErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  }

  const canSave = displayName.trim().length > 0 && !isSaving;

  return (
    <Card className="gap-0 p-6">
      <h2 className="font-heading text-xl font-bold tracking-tight">Thông tin cá nhân</h2>

      <div className="mt-5 flex items-center gap-4">
        <Avatar className="size-16 ring-2 ring-primary/40">
          {user.photoUrl && <AvatarImage src={user.photoUrl} alt={user.displayName} />}
          <AvatarFallback className="bg-primary/10 font-heading text-lg text-primary">
            {user.displayName.slice(0, 1).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="flex flex-col items-start gap-2">
          <div>
            <p className="text-sm font-bold">Ảnh đại diện hồ sơ</p>
            <p className="text-sm text-muted-foreground">Định dạng JPG, PNG hoặc WebP. Dung lượng tối đa 5MB.</p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleAvatarChange}
            className="hidden"
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
          >
            {isUploading ? <Loader2 className="animate-spin" /> : <Camera />}
            {isUploading ? "Đang tải lên…" : "Đổi ảnh đại diện"}
          </Button>
        </div>
      </div>

      <form onSubmit={handleSave} className="mt-6 border-t border-border pt-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="displayName" className="text-sm font-bold">Tên hiển thị</label>
            <Input
              id="displayName"
              value={displayName}
              maxLength={80}
              onChange={(e) => setDisplayName(e.target.value)}
              className="h-11"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="dateOfBirth" className="text-sm font-bold">Ngày tháng năm sinh</label>
            <Input
              id="dateOfBirth"
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="h-11"
            />
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <Button type="submit" size="lg" disabled={!canSave}>
            {isSaving && <Loader2 className="animate-spin" />}
            {isSaving ? "Đang lưu…" : "Lưu"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function ChangePasswordCard() {
  const { changePassword } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [show, setShow] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const strength = passwordStrength(newPassword);
  const rules = [
    { label: "Ít nhất 8 ký tự", ok: newPassword.length >= 8 },
    { label: "Bao gồm chữ hoa & chữ thường", ok: /[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword) },
    { label: "Có số hoặc ký tự đặc biệt", ok: /[0-9]/.test(newPassword) || /[^a-zA-Z0-9]/.test(newPassword) },
  ];
  const mismatch = confirmPassword.length > 0 && confirmPassword !== newPassword;
  const canSubmit =
    currentPassword.length > 0 && newPassword.length >= 8 && confirmPassword === newPassword && !isSaving;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setIsSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      toast.success("Đã cập nhật mật khẩu!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast.error(writeErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card className="gap-0 p-6">
      <h2 className="font-heading text-xl font-bold tracking-tight">Thay đổi mật khẩu</h2>

      <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
        <PasswordField
          id="currentPassword"
          label="Mật khẩu hiện tại"
          value={currentPassword}
          onChange={setCurrentPassword}
          show={show}
          onToggleShow={() => setShow((v) => !v)}
          autoComplete="current-password"
        />

        <PasswordField
          id="newPassword"
          label="Mật khẩu mới"
          value={newPassword}
          onChange={setNewPassword}
          show={show}
          onToggleShow={() => setShow((v) => !v)}
          autoComplete="new-password"
        />

        {newPassword.length > 0 && (
          <div className="rounded-xl bg-muted/50 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-bold">Độ mạnh mật khẩu</span>
              <span className="font-bold text-primary">{strength.label}</span>
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={cn("h-1 flex-1 rounded-full", i < strength.score ? "bg-primary" : "bg-border")}
                />
              ))}
            </div>
            <ul className="mt-3 flex flex-col gap-1.5">
              {rules.map((rule) => (
                <li key={rule.label} className="flex items-center gap-2 text-sm">
                  <CheckCircle2
                    className={cn("size-4 shrink-0", rule.ok ? "text-primary" : "text-muted-foreground/50")}
                  />
                  <span className={rule.ok ? "text-foreground" : "text-muted-foreground"}>{rule.label}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <PasswordField
          id="confirmPassword"
          label="Xác nhận mật khẩu mới"
          value={confirmPassword}
          onChange={setConfirmPassword}
          show={show}
          onToggleShow={() => setShow((v) => !v)}
          autoComplete="new-password"
          error={mismatch ? "Mật khẩu xác nhận không khớp" : undefined}
        />

        <div className="flex justify-end">
          <Button type="submit" variant="outline" size="lg" disabled={!canSubmit}>
            {isSaving && <Loader2 className="animate-spin" />}
            {isSaving ? "Đang cập nhật…" : "Cập nhật mật khẩu"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  show,
  onToggleShow,
  autoComplete,
  error,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  show: boolean;
  onToggleShow: () => void;
  autoComplete: string;
  error?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">{label}</label>
      <div className="relative flex items-center">
        <Input
          id={id}
          type={show ? "text" : "password"}
          value={value}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 pr-11"
        />
        <button
          type="button"
          aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          onClick={onToggleShow}
          className="absolute right-3 p-1 text-muted-foreground transition-colors hover:text-foreground"
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {error && <span className="text-sm text-destructive">{error}</span>}
    </div>
  );
}

function PartnerCard({ token, currentUserId }: { token: string | null; currentUserId: string }) {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const { data: partners, isLoading } = usePartners(token);
  const { data: results, isFetching } = useSearchUsers(debounced, token);
  const addPartner = useAddPartner(token);
  const removePartner = useRemovePartner(token);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search), 350);
    return () => clearTimeout(timer);
  }, [search]);

  const partnerIds = new Set((partners ?? []).map((p) => p.id));
  // Never offer the signed-in user as their own partner — the API rejects it anyway.
  const candidates = (results?.data ?? []).filter((u) => u.id !== currentUserId);

  async function handleAdd(partnerId: string) {
    try {
      await addPartner.mutateAsync(partnerId);
      toast.success("Đã thêm bạn đồng hành!");
    } catch (err) {
      toast.error(writeErrorMessage(err));
    }
  }

  async function handleRemove(partnerId: string) {
    try {
      await removePartner.mutateAsync(partnerId);
      toast.success("Đã gỡ bạn đồng hành.");
    } catch (err) {
      toast.error(writeErrorMessage(err));
    }
  }

  return (
    <Card className="gap-0 p-6">
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-heading text-xl font-bold tracking-tight">Partner đồng hành</h2>
        {partners && partners.length > 0 && (
          <span className="shrink-0 rounded-full bg-primary/15 px-3 py-1 text-sm font-bold text-primary">
            {partners.length} đã chọn
          </span>
        )}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Tìm kiếm và chọn bạn đồng hành để cùng chia sẻ nhật ký.
      </p>

      <div className="mt-5">
        <p className="mb-2 text-sm font-bold text-muted-foreground">Partner hiện tại</p>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Đang tải…</p>
        ) : partners && partners.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {partners.map((partner) => (
              <li
                key={partner.id}
                className="flex items-center gap-3 rounded-xl border border-border p-3"
              >
                <Avatar className="size-10">
                  {partner.photoUrl && <AvatarImage src={partner.photoUrl} alt={partner.displayName} />}
                  <AvatarFallback className="bg-primary/10 text-sm font-bold text-primary">
                    {partner.displayName.slice(0, 1).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{partner.displayName}</p>
                  <p className="truncate text-sm text-muted-foreground">@{partner.username} · Đã kết nối</p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Gỡ ${partner.displayName}`}
                  disabled={removePartner.isPending}
                  onClick={() => handleRemove(partner.id)}
                >
                  <Trash2 className="text-muted-foreground" />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
            Chưa có bạn đồng hành nào
          </p>
        )}
      </div>

      <div className="mt-6">
        <label htmlFor="partnerSearch" className="mb-2 block text-sm font-bold text-muted-foreground">
          Tìm kiếm partner
        </label>
        <div className="relative flex items-center">
          <Search className="absolute left-3.5 size-4 text-muted-foreground" />
          <Input
            id="partnerSearch"
            value={search}
            placeholder="Nhập tên hoặc username…"
            onChange={(e) => setSearch(e.target.value)}
            className="h-11 pl-10"
          />
        </div>

        <div className="mt-3">
          {isFetching && (
            <p className="flex items-center gap-2 p-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Đang tìm…
            </p>
          )}
          {!isFetching && candidates.length === 0 && (
            <p className="p-2 text-sm text-muted-foreground">
              {debounced ? "Không tìm thấy người dùng phù hợp." : "Nhập từ khoá để tìm bạn đồng hành."}
            </p>
          )}
          <ul className="flex flex-col gap-1">
            {candidates.map((candidate) => {
              const added = partnerIds.has(candidate.id);
              return (
                <li key={candidate.id}>
                  <button
                    type="button"
                    disabled={added || addPartner.isPending}
                    onClick={() => handleAdd(candidate.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors",
                      added ? "bg-primary/10" : "hover:bg-muted",
                    )}
                  >
                    <Avatar className="size-9">
                      {candidate.photoUrl && <AvatarImage src={candidate.photoUrl} alt={candidate.name} />}
                      <AvatarFallback className="bg-secondary text-sm font-bold">
                        {candidate.name.slice(0, 1).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{candidate.name}</p>
                      <p className="truncate text-sm text-muted-foreground">@{candidate.username}</p>
                    </div>
                    {added && <Check className="size-4 shrink-0 text-primary" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </Card>
  );
}

function PreferencesCard({ onSignOut }: { onSignOut: () => void }) {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <Card className="gap-0 p-6">
      <h2 className="font-heading text-xl font-bold tracking-tight">Tuỳ chọn</h2>

      <div className="mt-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Moon className="size-4 text-muted-foreground" />
          <div>
            <p className="text-sm font-bold">Chế độ tối</p>
            <p className="text-sm text-muted-foreground">Đổi giao diện sáng/tối cho toàn ứng dụng</p>
          </div>
        </div>
        <Switch
          checked={resolvedTheme === "dark"}
          onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
        />
      </div>

      <div className="mt-5 border-t border-border pt-5">
        <Button type="button" variant="destructive" size="lg" onClick={onSignOut}>
          <LogOut />
          Đăng xuất
        </Button>
      </div>
    </Card>
  );
}
