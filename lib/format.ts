import { format } from "date-fns";
import { Place } from "@/lib/types";

export function formatVisitedDate(isoDate?: string): string {
  if (!isoDate) return "Chưa rõ ngày";
  return format(new Date(isoDate), "MMM d, yyyy");
}

export function checklistProgress(place: Place): { done: number; total: number } {
  const total = place.checklist.length;
  const done = place.checklist.filter((item) => item.done).length;
  return { done, total };
}

export function monthGroupKey(isoDate?: string): string {
  if (!isoDate) return "unknown";
  const d = new Date(isoDate);
  return `${d.getFullYear()}-${d.getMonth()}`;
}

export function monthGroupLabel(isoDate?: string): string {
  if (!isoDate) return "Chưa rõ ngày";
  const d = new Date(isoDate);
  return `Tháng ${d.getMonth() + 1}/${d.getFullYear()}`;
}
