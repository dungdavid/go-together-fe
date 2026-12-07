"use client";

import { Sparkles, MapPin, CalendarDays } from "lucide-react";
import { DraftPatch, JourneyDraft } from "@/components/add-journey/journey-draft";
import { ProvinceCombobox } from "@/components/add-journey/province-combobox";
import { PerspectivePicker } from "@/components/add-journey/perspective-picker";
import CoordinatePickerMap from "@/components/add-journey/coordinate-picker-map-loader";
import { DatePicker } from "@/components/ui/date-picker";
import { provinceSubRegion, provinces, regionLabels } from "@/lib/vietnam-provinces";
import { cn } from "@/lib/utils";

export function StepDestination({
  draft,
  onChange,
  visitedNames,
}: {
  draft: JourneyDraft;
  onChange: (patch: DraftPatch) => void;
  visitedNames: Set<string>;
}) {
  const subRegion = draft.province ? provinceSubRegion[draft.province] : undefined;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-1 text-sm font-bold">
          Tỉnh thành <span className="font-bold text-primary">*</span>
        </label>
        <ProvinceCombobox
          value={draft.province}
          onChange={(province) => onChange({ province })}
          visitedNames={visitedNames}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="flex items-center gap-1 text-sm font-bold">
          Tên địa điểm &amp; Kỷ niệm <span className="font-bold text-primary">*</span>
        </label>
        <input
          value={draft.placeName}
          onChange={(e) => onChange({ placeName: e.target.value })}
          placeholder="VD: Đà Lạt mộng mơ, Tà Xùa đón gió..."
          className="w-full rounded-xl bg-muted px-4 py-2.5 text-sm outline-none ring-primary/40 transition-colors focus:bg-secondary focus:ring-2"
        />
        <p className="text-sm text-muted-foreground">Tên sẽ hiển thị trên bản đồ &amp; thẻ hành trình.</p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-bold">Vùng miền</label>
        <div className="flex items-center justify-between rounded-xl border border-dashed border-border px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <Sparkles className="size-[18px] text-primary" />
            <span className="text-sm font-bold text-muted-foreground">
              {draft.province ? `${regionLabelFor(draft.province)}${subRegion ? ` · ${subRegion}` : ""}` : "Chọn tỉnh thành trước"}
            </span>
          </div>
          <span className="hidden text-sm tracking-tight text-muted-foreground sm:inline">
            (Tự động nhận diện theo tỉnh)
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-1 text-sm font-bold">
          Ai đã đi? <span className="font-bold text-primary">*</span>
        </label>
        <PerspectivePicker value={draft.perspective} onChange={(perspective) => onChange({ perspective })} />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-bold">Thời gian chuyến đi</label>
        <div className="grid grid-cols-2 gap-3">
          <DatePicker
            value={draft.startDate}
            onChange={(startDate) => onChange({ startDate })}
            trigger={({ label }) => (
              <button type="button" className="flex w-full items-center gap-2.5 rounded-xl bg-muted px-3.5 py-2.5 text-left transition-colors hover:bg-secondary active:scale-[0.98]">
                <CalendarDays className="size-[18px] shrink-0 text-muted-foreground" />
                <span className="flex min-w-0 flex-col">
                  <span className="text-sm uppercase tracking-wider text-muted-foreground">Khởi hành</span>
                  <span className={cn("truncate text-sm font-bold", !label && "text-muted-foreground")}>{label || "Chọn ngày"}</span>
                </span>
              </button>
            )}
          />
          <DatePicker
            value={draft.endDate}
            onChange={(endDate) => onChange({ endDate })}
            align="end"
            trigger={({ label }) => (
              <button type="button" className="flex w-full items-center gap-2.5 rounded-xl bg-muted px-3.5 py-2.5 text-left transition-colors hover:bg-secondary active:scale-[0.98]">
                <CalendarDays className="size-[18px] shrink-0 text-muted-foreground" />
                <span className="flex min-w-0 flex-col">
                  <span className="text-sm uppercase tracking-wider text-muted-foreground">Kết thúc</span>
                  <span className={cn("truncate text-sm font-bold", !label && "text-muted-foreground")}>{label || "Chọn ngày"}</span>
                </span>
              </button>
            )}
          />
        </div>
        <p className="text-sm text-muted-foreground">Dùng để xếp dòng thời gian lũy kế.</p>
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-sm font-bold">Định vị toạ độ trên bản đồ</label>
        <CoordinatePickerMap
          lat={draft.lat}
          lng={draft.lng}
          province={draft.province}
          onChange={(lat, lng) => onChange({ lat, lng })}
        />
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" />
          <span className="font-mono">
            {draft.lat.toFixed(4)}, {draft.lng.toFixed(4)}
          </span>
          <span>· bấm hoặc kéo ghim trên bản đồ để đổi vị trí.</span>
        </div>
      </div>
    </div>
  );
}

function regionLabelFor(provinceName: string): string {
  const province = provinces.find((p) => p.name === provinceName);
  return province ? regionLabels[province.region] : "";
}
