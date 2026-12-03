"use client";

import { AddJourneyWizard } from "@/components/add-journey/add-journey-wizard";
import { useAddJourneyModal } from "@/lib/add-journey-modal-context";

export function AddJourneyModal() {
  const { isOpen, close } = useAddJourneyModal();

  if (!isOpen) return null;

  return <AddJourneyWizard isModal onClose={close} />;
}
