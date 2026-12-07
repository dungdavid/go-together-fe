"use client";

import { useMemo } from "react";
import { Select, type SelectOption } from "@/components/ui/select";
import { provinces, regionLabels } from "@/lib/vietnam-provinces";

export function ProvinceCombobox({
  value,
  onChange,
  visitedNames,
}: {
  value: string | null;
  onChange: (province: string) => void;
  visitedNames: Set<string>;
}) {
  const options = useMemo<SelectOption[]>(
    () =>
      provinces.map((p) => ({
        value: p.name,
        label: p.name,
        description: visitedNames.has(p.asciiName) ? "Đã đến" : "Chưa đi",
        badge: regionLabels[p.region],
      })),
    [visitedNames],
  );

  return (
    <Select
      value={value}
      onValueChange={onChange}
      options={options}
      placeholder="Tìm tỉnh thành..."
      searchable
      searchPlaceholder="Tìm trong 63 tỉnh thành..."
    />
  );
}
