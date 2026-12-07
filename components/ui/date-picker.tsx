"use client";

import { useState, type ReactElement } from "react";
import { Popover } from "@base-ui/react/popover";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { vi } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const WEEKDAY_LABELS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

export function formatPickedDate(value?: string): string {
  if (!value) return "";
  return format(parseISO(value), "d MMM yyyy", { locale: vi });
}

export function DatePicker({
  value,
  onChange,
  trigger,
  align = "start",
}: {
  value?: string;
  onChange: (value: string) => void;
  trigger: (props: { open: boolean; label: string }) => ReactElement;
  align?: "start" | "center" | "end";
}) {
  const selected = value ? parseISO(value) : undefined;
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => selected ?? new Date());

  const monthStart = startOfMonth(viewMonth);
  const monthEnd = endOfMonth(viewMonth);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) setViewMonth(selected ?? new Date());
  }

  function selectDay(day: Date) {
    onChange(format(day, "yyyy-MM-dd"));
    setOpen(false);
  }

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger render={trigger({ open, label: formatPickedDate(value) })} />
      <Popover.Portal>
        <Popover.Positioner side="bottom" align={align} sideOffset={8} className="z-50">
          <Popover.Popup className="w-72 origin-[var(--transform-origin)] rounded-2xl bg-popover p-3 text-popover-foreground shadow-lg outline-none duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
            <div className="flex items-center justify-between pb-2">
              <button
                type="button"
                onClick={() => setViewMonth((m) => subMonths(m, 1))}
                aria-label="Tháng trước"
                className="flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-90"
              >
                <ChevronLeft className="size-4" />
              </button>
              <span className="text-sm font-bold capitalize">{format(viewMonth, "MMMM yyyy", { locale: vi })}</span>
              <button
                type="button"
                onClick={() => setViewMonth((m) => addMonths(m, 1))}
                aria-label="Tháng sau"
                className="flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-90"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 pb-1 text-center text-sm text-muted-foreground">
              {WEEKDAY_LABELS.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {days.map((day) => {
                const inMonth = isSameMonth(day, viewMonth);
                const isSelected = selected ? isSameDay(day, selected) : false;
                const isCurrentDay = isToday(day);
                return (
                  <button
                    key={day.toISOString()}
                    type="button"
                    onClick={() => selectDay(day)}
                    className={cn(
                      "flex size-9 items-center justify-center rounded-full text-sm transition-all active:scale-90",
                      !inMonth && "text-muted-foreground/40 hover:bg-muted/50",
                      inMonth && !isSelected && "text-foreground hover:bg-muted",
                      isSelected && "bg-primary font-bold text-primary-foreground",
                      !isSelected && isCurrentDay && "ring-2 ring-primary/40",
                    )}
                  >
                    {format(day, "d")}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => selectDay(new Date())}
                className="text-sm font-bold text-primary transition-colors hover:text-foreground"
              >
                Hôm nay
              </button>
              {value && (
                <button
                  type="button"
                  onClick={() => {
                    onChange("");
                    setOpen(false);
                  }}
                  className="text-sm font-bold text-muted-foreground transition-colors hover:text-destructive"
                >
                  Xoá ngày
                </button>
              )}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
