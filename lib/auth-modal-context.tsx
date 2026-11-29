"use client";

import { createContext, useContext, useMemo, useState } from "react";

type AuthModalMode = "login" | "register" | null;

interface AuthModalContextValue {
  mode: AuthModalMode;
  openLogin: () => void;
  openRegister: () => void;
  close: () => void;
}

const AuthModalContext = createContext<AuthModalContextValue | null>(null);

export function AuthModalProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<AuthModalMode>(null);

  const value = useMemo<AuthModalContextValue>(
    () => ({
      mode,
      openLogin: () => setMode("login"),
      openRegister: () => setMode("register"),
      close: () => setMode(null),
    }),
    [mode],
  );

  return <AuthModalContext.Provider value={value}>{children}</AuthModalContext.Provider>;
}

export function useAuthModal(): AuthModalContextValue {
  const ctx = useContext(AuthModalContext);
  if (!ctx) throw new Error("useAuthModal must be used within AuthModalProvider");
  return ctx;
}
