"use client";

import { createContext, useContext, useMemo, useState } from "react";

interface AddJourneyModalContextValue {
  isOpen: boolean;
  open: () => void;
  close: () => void;
}

const AddJourneyModalContext = createContext<AddJourneyModalContextValue | null>(null);

export function AddJourneyModalProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const value = useMemo<AddJourneyModalContextValue>(
    () => ({
      isOpen,
      open: () => setIsOpen(true),
      close: () => setIsOpen(false),
    }),
    [isOpen],
  );

  return <AddJourneyModalContext.Provider value={value}>{children}</AddJourneyModalContext.Provider>;
}

export function useAddJourneyModal(): AddJourneyModalContextValue {
  const ctx = useContext(AddJourneyModalContext);
  if (!ctx) throw new Error("useAddJourneyModal must be used within AddJourneyModalProvider");
  return ctx;
}
