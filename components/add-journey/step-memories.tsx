"use client";

import { useRef, useState, type DragEvent } from "react";
import Image from "next/image";
import { ImagePlus, Lock, Globe, Star, X, Heart, ChevronRight, Check } from "lucide-react";
import { DraftPatch, DraftPhoto, JourneyDraft, makeId } from "@/components/add-journey/journey-draft";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const MAX_PHOTOS = 15;
const MAX_STORY = 500;

const RATING_LEVELS = [
  { value: 1, label: "Bình thường" },
  { value: 2, label: "Hơi đáng nhớ" },
  { value: 3, label: "Đáng nhớ" },
  { value: 4, label: "Rất đáng nhớ" },
  { value: 5, label: "Cực kỳ đáng nhớ" },
] as const;

function ratingLabel(rating: number): string {
  return RATING_LEVELS.find((level) => level.value === rating)?.label ?? "Chưa đánh giá";
}

export function StepMemories({
  draft,
  onChange,
}: {
  draft: JourneyDraft;
  onChange: (patch: DraftPatch) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isDraggingOver, setIsDraggingOver] = useState(false);

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    if (draft.photos.length >= MAX_PHOTOS) return;
    setIsDraggingOver(true);
  }

  function handleDragLeave(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDraggingOver(false);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDraggingOver(false);
    addFiles(e.dataTransfer.files);
  }

  function setPhotos(updater: (prev: DraftPhoto[]) => DraftPhoto[]) {
    onChange((prev) => ({ photos: updater(prev.photos) }));
  }

  function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const imageFiles = Array.from(files).filter((file) => file.type.startsWith("image/"));
    setPhotos((prev) => {
      const remainingSlots = MAX_PHOTOS - prev.length;
      const toAdd = imageFiles.slice(0, Math.max(0, remainingSlots));
      const newPhotos: DraftPhoto[] = toAdd.map((file, index) => ({
        id: makeId("photo"),
        file,
        previewUrl: URL.createObjectURL(file),
        isCover: prev.length === 0 && index === 0,
      }));
      return [...prev, ...newPhotos];
    });
  }

  function removePhoto(id: string) {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      const next = prev.filter((p) => p.id !== id);
      if (next.length > 0 && !next.some((p) => p.isCover)) next[0].isCover = true;
      return next;
    });
  }

  function setCover(id: string) {
    setPhotos((prev) => prev.map((p) => ({ ...p, isCover: p.id === id })));
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Ảnh kỷ niệm</h3>
          <span className="text-xs uppercase tracking-widest text-muted-foreground">
            Đã tải {draft.photos.length}/{MAX_PHOTOS} ảnh
          </span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <div
          role="button"
          tabIndex={0}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click();
          }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          aria-disabled={draft.photos.length >= MAX_PHOTOS}
          className={cn(
            "group flex w-full cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed p-5 text-center transition-all",
            isDraggingOver ? "border-primary bg-muted/60" : "border-border bg-muted/30 hover:border-primary/50 hover:bg-muted/50",
            draft.photos.length >= MAX_PHOTOS && "pointer-events-none cursor-not-allowed opacity-60",
          )}
        >
          <div className="flex size-12 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary transition-all group-hover:scale-105 group-hover:shadow-[0_0_24px_-4px_rgba(255,90,60,0.4)]">
            <ImagePlus className="size-[26px]" />
          </div>
          <div className="space-y-0.5">
            <p className="text-sm text-foreground/90">
              Kéo thả ảnh vào đây hoặc <span className="font-medium text-primary">dán liên kết</span> Google Photos / Imgur
            </p>
            <p className="text-xs text-muted-foreground">Hỗ trợ JPG, PNG, WebP · Tối đa {MAX_PHOTOS} ảnh · 10MB/ảnh</p>
          </div>
        </div>

        {draft.photos.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {draft.photos.map((photo) => (
              <div key={photo.id} className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-muted">
                <Image
                  src={photo.previewUrl}
                  alt=""
                  fill
                  unoptimized
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                {photo.isCover ? (
                  <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-black">
                    <Star className="size-3" fill="currentColor" />
                    Ảnh bìa
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCover(photo.id)}
                    className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    Đặt làm ảnh bìa
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => removePhoto(photo.id)}
                  aria-label="Xóa ảnh"
                  className="absolute right-2 top-2 flex size-6 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm font-medium" htmlFor="trip-story">
            <Heart className="size-[18px] text-entity-shared" />
            Câu chuyện hành trình
          </label>
          <span className="text-xs text-muted-foreground">Giọng văn tự do</span>
        </div>
        <textarea
          id="trip-story"
          rows={4}
          maxLength={MAX_STORY}
          value={draft.story}
          onChange={(e) => onChange({ story: e.target.value })}
          placeholder="Cảm xúc, thời tiết, hoặc khoảnh khắc bất ngờ nhất..."
          className="w-full resize-none rounded-2xl border border-border bg-muted/50 p-4 text-sm leading-relaxed shadow-inner outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-primary/40"
        />
        <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
          <span className="italic">Gợi ý: Cảm xúc, thời tiết, hoặc khoảnh khắc bất ngờ nhất...</span>
          <span className="font-mono">
            {draft.story.length} / {MAX_STORY} ký tự
          </span>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <DropdownMenu>
          <DropdownMenuTrigger className="flex w-full flex-col gap-3 rounded-2xl bg-muted/50 p-4 text-left transition-colors hover:bg-muted/70">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Đáng nhớ</span>
              <ChevronRight className="size-4 text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-1 text-primary">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className={cn("size-5", n <= draft.memorableRating ? "fill-primary" : "fill-none text-muted-foreground")} />
                ))}
              </div>
              <p className="text-xs font-medium text-muted-foreground">{ratingLabel(draft.memorableRating)}</p>
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Chọn mức độ</DropdownMenuLabel>
              {RATING_LEVELS.map((level) => (
                <DropdownMenuItem
                  key={level.value}
                  onClick={() => onChange({ memorableRating: level.value })}
                  className={cn("justify-between", draft.memorableRating === level.value && "bg-primary/15 text-primary")}
                >
                  <span>{level.label}</span>
                  {draft.memorableRating === level.value ? (
                    <Check className="size-4" />
                  ) : (
                    <span className="text-xs text-muted-foreground">{level.value}★</span>
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger className="flex w-full flex-col gap-3 rounded-2xl bg-muted/50 p-4 text-left transition-colors hover:bg-muted/70">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Người xem</span>
              <ChevronRight className="size-4 text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-medium",
                  draft.privacy === "private" ? "bg-entity-shared/15 text-entity-shared" : "bg-primary/15 text-primary",
                )}
              >
                {draft.privacy === "private" ? <Lock className="size-[15px]" /> : <Globe className="size-[15px]" />}
                {draft.privacy === "private" ? "Chỉ hai đứa" : "Công khai"}
              </span>
              <p className="text-xs font-medium text-muted-foreground">
                {draft.privacy === "private" ? "Riêng tư và an toàn" : "Ai có link đều có thể xem"}
              </p>
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Ai có thể xem kỷ niệm này?</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => onChange({ privacy: "public" })} className="items-start gap-2.5">
                <Globe className="mt-0.5 size-[18px] shrink-0 text-muted-foreground" />
                <div className="space-y-0.5">
                  <p className="font-medium text-foreground">Mọi người</p>
                  <p className="text-xs text-muted-foreground">Ai có link đều có thể xem.</p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onChange({ privacy: "private" })}
                className={cn("items-start gap-2.5", draft.privacy === "private" && "bg-entity-shared/10")}
              >
                <Lock className="mt-0.5 size-[18px] shrink-0 text-entity-shared" />
                <div className="flex-1 space-y-0.5">
                  <p className="font-medium text-foreground">Chỉ hai đứa</p>
                  <p className="text-xs text-muted-foreground">Chỉ hai người trong kỷ niệm có thể xem.</p>
                </div>
                {draft.privacy === "private" && <Check className="mt-0.5 size-4 shrink-0 text-entity-shared" />}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
