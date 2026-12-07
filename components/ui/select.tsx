"use client";

import { useState, type ElementType, type ReactNode } from "react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox";
import { AlertCircle, Check, ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  icon?: ElementType;
  avatarUrl?: string;
  badge?: string;
  disabled?: boolean;
}

interface SharedProps {
  value?: string | null;
  onValueChange?: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  label?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  triggerIcon?: ElementType;
  className?: string;
}

export function Select({
  searchable,
  searchPlaceholder,
  ...props
}: SharedProps & { searchable?: boolean; searchPlaceholder?: string }) {
  if (searchable) return <SearchableSelect {...props} searchPlaceholder={searchPlaceholder ?? "Tìm kiếm..."} />;
  return <BasicSelect {...props} />;
}

function triggerContent(option: SelectOption | undefined, placeholder: string, TriggerIcon?: ElementType) {
  if (!option) return <span className="truncate text-muted-foreground">{placeholder}</span>;
  return (
    <span className="flex min-w-0 items-center gap-2">
      {option.icon && <option.icon className="size-[18px] shrink-0 text-primary" />}
      {option.avatarUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={option.avatarUrl} alt="" className="size-5 shrink-0 rounded-full object-cover" />
      )}
      {!option.icon && !option.avatarUrl && TriggerIcon && <TriggerIcon className="size-[18px] shrink-0 text-muted-foreground" />}
      <span className="truncate font-bold">{option.label}</span>
    </span>
  );
}

function triggerClassName(open: boolean, error: string | undefined, disabled: boolean | undefined) {
  return cn(
    "flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-sm outline-none transition-all",
    error ? "bg-destructive/10 ring-2 ring-destructive/40" : cn("bg-muted hover:bg-secondary", open && "bg-secondary ring-2 ring-primary/40"),
    disabled && "cursor-not-allowed opacity-50",
  );
}

function popupClassName() {
  return "min-w-[var(--anchor-width)] origin-[var(--transform-origin)] rounded-2xl bg-popover p-1.5 text-popover-foreground shadow-lg outline-none data-[open]:animate-in data-[open]:fade-in-0 data-[open]:zoom-in-95 data-[closed]:animate-out data-[closed]:fade-out-0 data-[closed]:zoom-out-95";
}

function itemRowClassName() {
  return "flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm outline-none transition-colors data-[highlighted]:bg-secondary data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40";
}

function OptionRow({ option, ItemText, ItemIndicator }: { option: SelectOption; ItemText: ElementType; ItemIndicator: ElementType }) {
  return (
    <>
      <span className="flex min-w-0 items-center gap-2.5">
        {option.icon && <option.icon className="size-[18px] shrink-0 text-muted-foreground" />}
        {option.avatarUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={option.avatarUrl} alt="" className="size-7 shrink-0 rounded-full object-cover" />
        )}
        <span className="flex min-w-0 flex-col">
          <ItemText className="truncate font-bold">{option.label}</ItemText>
          {option.description && <span className="truncate text-sm text-muted-foreground">{option.description}</span>}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {option.badge && <span className="rounded-md bg-muted px-2 py-0.5 text-sm text-muted-foreground">{option.badge}</span>}
        <ItemIndicator>
          <Check className="size-[18px] text-primary" />
        </ItemIndicator>
      </span>
    </>
  );
}

function Field({ label, helperText, error, className, children }: { label?: string; helperText?: string; error?: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label && <label className="text-sm font-bold">{label}</label>}
      {children}
      {helperText && !error && <p className="text-sm text-muted-foreground">{helperText}</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

function BasicSelect({ value, onValueChange, options, placeholder = "Chọn...", label, helperText, error, disabled, triggerIcon: TriggerIcon, className }: SharedProps) {
  const [open, setOpen] = useState(false);

  return (
    <Field label={label} helperText={helperText} error={error} className={className}>
      <SelectPrimitive.Root value={value ?? null} onValueChange={(next) => onValueChange?.(next as string)} disabled={disabled} onOpenChange={setOpen}>
        <SelectPrimitive.Trigger className={triggerClassName(open, error, disabled)}>
          <SelectPrimitive.Value placeholder={<span className="truncate text-muted-foreground">{placeholder}</span>}>
            {(selectedValue: string | null) => triggerContent(options.find((o) => o.value === selectedValue), placeholder, TriggerIcon)}
          </SelectPrimitive.Value>
          {error ? (
            <AlertCircle className="size-[18px] shrink-0 text-destructive" />
          ) : (
            <ChevronDown className={cn("size-[18px] shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
          )}
        </SelectPrimitive.Trigger>

        <SelectPrimitive.Portal>
          <SelectPrimitive.Positioner className="z-50 outline-none" side="bottom" align="start" sideOffset={8} alignItemWithTrigger={false}>
            <SelectPrimitive.Popup className={popupClassName()}>
              <SelectPrimitive.List className="flex max-h-64 flex-col gap-0.5 overflow-y-auto">
                {options.map((option) => (
                  <SelectPrimitive.Item key={option.value} value={option.value} disabled={option.disabled} className={itemRowClassName()}>
                    <OptionRow option={option} ItemText={SelectPrimitive.ItemText} ItemIndicator={SelectPrimitive.ItemIndicator} />
                  </SelectPrimitive.Item>
                ))}
              </SelectPrimitive.List>
            </SelectPrimitive.Popup>
          </SelectPrimitive.Positioner>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </Field>
  );
}

function SearchableSelect({
  value,
  onValueChange,
  options,
  placeholder = "Chọn...",
  label,
  helperText,
  error,
  disabled,
  triggerIcon: TriggerIcon,
  className,
  searchPlaceholder,
}: SharedProps & { searchPlaceholder: string }) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value) ?? null;

  return (
    <Field label={label} helperText={helperText} error={error} className={className}>
      <ComboboxPrimitive.Root
        items={options}
        value={selected}
        onValueChange={(next) => onValueChange?.((next as SelectOption | null)?.value ?? "")}
        disabled={disabled}
        onOpenChange={setOpen}
        isItemEqualToValue={(a: SelectOption, b: SelectOption) => a.value === b.value}
      >
        <ComboboxPrimitive.Trigger className={triggerClassName(open, error, disabled)}>
          <ComboboxPrimitive.Value placeholder={<span className="truncate text-muted-foreground">{placeholder}</span>}>
            {() => triggerContent(selected ?? undefined, placeholder, TriggerIcon)}
          </ComboboxPrimitive.Value>
          {error ? (
            <AlertCircle className="size-[18px] shrink-0 text-destructive" />
          ) : (
            <ChevronDown className={cn("size-[18px] shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
          )}
        </ComboboxPrimitive.Trigger>

        <ComboboxPrimitive.Portal>
          <ComboboxPrimitive.Positioner className="z-50 outline-none" side="bottom" align="start" sideOffset={8}>
            <ComboboxPrimitive.Popup className={popupClassName()}>
              <div className="flex items-center gap-2 px-2.5 pb-1.5 pt-1">
                <Search className="size-4 shrink-0 text-muted-foreground" />
                <ComboboxPrimitive.Input
                  placeholder={searchPlaceholder}
                  className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                />
              </div>
              <ComboboxPrimitive.Empty className="px-3 py-2.5 text-sm text-muted-foreground">Không tìm thấy kết quả</ComboboxPrimitive.Empty>
              <ComboboxPrimitive.List className="flex max-h-64 flex-col gap-0.5 overflow-y-auto">
                {(option: SelectOption) => (
                  <ComboboxPrimitive.Item key={option.value} value={option} disabled={option.disabled} className={itemRowClassName()}>
                    <OptionRow option={option} ItemText="span" ItemIndicator={ComboboxPrimitive.ItemIndicator} />
                  </ComboboxPrimitive.Item>
                )}
              </ComboboxPrimitive.List>
            </ComboboxPrimitive.Popup>
          </ComboboxPrimitive.Positioner>
        </ComboboxPrimitive.Portal>
      </ComboboxPrimitive.Root>
    </Field>
  );
}
