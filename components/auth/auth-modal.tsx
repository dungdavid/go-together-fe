"use client";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAuthModal } from "@/lib/auth-modal-context";
import { LoginForm } from "@/components/auth/login-form";
import { RegisterForm } from "@/components/auth/register-form";

export function AuthModal() {
  const { mode, close, openLogin, openRegister } = useAuthModal();

  return (
    <Dialog open={mode !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent
        showCloseButton={false}
        className="w-auto max-w-[calc(100%-2rem)] border-none bg-transparent p-0 shadow-none ring-0"
      >
        <DialogTitle className="sr-only">
          {mode === "register" ? "Tạo tài khoản" : "Đăng nhập"}
        </DialogTitle>
        {mode === "login" && (
          <LoginForm onSuccess={close} onClose={close} onSwitchToRegister={openRegister} />
        )}
        {mode === "register" && (
          <RegisterForm onSuccess={close} onClose={close} onSwitchToLogin={openLogin} />
        )}
      </DialogContent>
    </Dialog>
  );
}
