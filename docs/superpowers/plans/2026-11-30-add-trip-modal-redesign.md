# Add Trip Modal — Cinematic Bento Noir Restyle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle Step 3 ("Kỷ niệm") of the "Thêm chuyến đi" wizard and its shared modal chrome (header/stepper/footer/live preview) to match the "Cinematic Bento Noir" mockup, while keeping all existing backend/API integration unchanged.

**Architecture:** Pure presentation-layer edit inside four existing React components (`stepper-pills.tsx`, `add-journey-wizard.tsx`, `step-memories.tsx`, `live-preview-card.tsx`). No new routes, no new API calls, no new data fields — every change reads/writes the existing `JourneyDraft` shape via the existing `patchDraft`/`onChange` callbacks.

**Tech Stack:** Next.js 16 / React 19, Tailwind v4 (CSS-variable theme already defined in `app/globals.css`), `lucide-react` icons, `@base-ui/react` Menu primitives wrapped as `components/ui/dropdown-menu.tsx`.

## Global Constraints

- Spec: `docs/superpowers/specs/2026-11-30-add-trip-modal-redesign-design.md`.
- Scope is Step 3 content + shared modal chrome ONLY. Do not modify `step-destination.tsx` or `step-experiences.tsx`.
- Do not add Playfair Display or Inter, or touch `app/layout.tsx` font config. Keep Roboto Mono site-wide.
- Do not add new CSS variables / edit `app/globals.css`. The dark theme tokens (`--card:#18181B`, `--background:#09090B`, `--border:rgba(255,255,255,.08)`, `--entity-shared:#FB7185`, `--entity-partner-a:#38BDF8`) already match the mockup and must be reused via existing Tailwind utility classes (`bg-card`, `border-border`, `text-entity-shared`, `text-entity-partner-a`, etc.) — never hardcode hex colors.
- Do not change `components/add-journey/journey-draft.ts`, `lib/api.ts`, or `lib/cloudinary.ts`. No new fields on `JourneyDraft`.
- The "paste Google Photos/Imgur link" text is decorative only — do not wire it to any handler or fake API call.
- This repository has **no test framework configured** (`package.json` has no jest/vitest/playwright, `find` for `*.test.*`/`*.spec.*` returns nothing). Do not introduce one. Each task's verification step is: `npx tsc --noEmit` (type safety), `npm run lint` (ESLint), and a manual check in the running dev server (`npm run dev`) — this matches how this codebase is actually verified today.
- Commit after each task with `git add <files touched by that task>` (never `git add -A`).

---

### Task 1: Stepper pills — completed/active visual states

**Files:**
- Modify: `components/add-journey/stepper-pills.tsx:1-44` (full-file rewrite)

**Interfaces:**
- Consumes: nothing new.
- Produces: `StepperPills({ current }: { current: 1 | 2 | 3 })` — same exported signature as before (`add-journey-wizard.tsx` calls `<StepperPills current={step} />` and must keep working unmodified).

- [ ] **Step 1: Rewrite the component**

Replace the entire file with:

```tsx
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const steps = [
  { step: 1, label: "Điểm đến" },
  { step: 2, label: "Trải nghiệm" },
  { step: 3, label: "Kỷ niệm" },
] as const;

export function StepperPills({ current }: { current: 1 | 2 | 3 }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {steps.map(({ step, label }) => {
        const isDone = step < current;
        const isActive = step === current;
        return (
          <div
            key={step}
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all",
              isActive
                ? "border-white/20 bg-gradient-to-r from-primary to-entity-shared font-semibold tracking-wide text-white shadow-[0_0_16px_-2px_rgba(255,90,60,0.45)]"
                : isDone
                  ? "border-border bg-secondary/80 text-muted-foreground"
                  : "border-border bg-secondary text-muted-foreground opacity-70",
            )}
          >
            {isDone ? (
              <Check className="size-3.5 text-entity-partner-a" />
            ) : isActive ? (
              <span className="size-2 rounded-full bg-white animate-pulse" />
            ) : (
              <span className="size-1 rounded-full bg-current" />
            )}
            <span>
              {step}. {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
```

This drops the unused per-step `icon` field (`MapPin`/`Backpack`/`Sparkles`) since the new design no longer renders a type icon for any state — completed steps show a sky-blue check (`text-entity-partner-a`, matches mockup's `#38BDF8`), the active step shows a pulsing white dot instead of its icon, and upcoming steps keep the existing plain dot.

- [ ] **Step 2: Typecheck and lint**

Run:
```bash
npx tsc --noEmit
npm run lint
```
Expected: both exit with no errors (no unused-import warnings for the removed `MapPin`/`Backpack`/`Sparkles`/icon destructure).

- [ ] **Step 3: Manual visual check**

Run `npm run dev`, open the app, click "Thêm chuyến đi" to open the modal. Confirm:
- Step 1 pill (active, since wizard opens on step 1) shows the gradient pill with a pulsing white dot, not an icon.
- Advance to step 2 — step 1's pill becomes a dark pill with a sky-blue check mark; step 2 becomes the active gradient pill.

- [ ] **Step 4: Commit**

```bash
git add components/add-journey/stepper-pills.tsx
git commit -m "style: restyle stepper pills to match Cinematic Bento Noir mockup"
```

---

### Task 2: Modal chrome — hairline dividers, noir aside panel, readiness notice

**Files:**
- Modify: `components/add-journey/add-journey-wizard.tsx:5` (import line)
- Modify: `components/add-journey/add-journey-wizard.tsx:101-135` (desktop header + two-column body grid)
- Modify: `components/add-journey/add-journey-wizard.tsx:137` (footer opening tag, separately)

**Interfaces:**
- Consumes: `journeyStats.destinationsCount` (already imported at line 16, unchanged export from `@/lib/dashboard-data`), `LivePreviewCard({ draft, step })` (unchanged signature from Task 6).
- Produces: nothing new — this task only edits JSX inside the existing `AddJourneyWizard` component.

- [ ] **Step 1: Add the `Sparkles` icon import**

Change line 5 from:
```tsx
import { ArrowLeft, ArrowRight, Bookmark, Check, ChevronDown, Eye, Save, X } from "lucide-react";
```
to:
```tsx
import { ArrowLeft, ArrowRight, Bookmark, Check, ChevronDown, Eye, Save, Sparkles, X } from "lucide-react";
```

- [ ] **Step 2: Replace the header-through-body-grid block**

Replace lines 101-137 (from the `<header` opening tag through the `</div>` that closes the two-column grid, i.e. everything up to but not including `<footer`) with:

```tsx
          <header className="relative flex shrink-0 flex-col gap-4 border-b border-border bg-secondary/40 px-8 pb-5 pt-7">
            <div className="flex items-start justify-between">
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="size-1.5 rounded-full bg-primary shadow-[0_0_8px_#ff5a3c]" />
                  <span className="text-xs font-semibold uppercase tracking-widest text-primary">{headerEyebrow}</span>
                </div>
                <h2 className="mt-1 font-heading text-3xl tracking-tight">Thêm chuyến đi</h2>
              </div>
              <button
                aria-label="Đóng hộp thoại"
                onClick={close}
                className="flex size-9 items-center justify-center rounded-full bg-secondary text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="flex items-center justify-between pt-1">
              <StepperPills current={step} />
              <span className="font-mono text-xs tracking-wider text-muted-foreground">Bước {step}/3</span>
            </div>
          </header>

          <div className="grid min-h-0 flex-1 grid-cols-12 divide-x divide-border overflow-y-auto">
            <section className="col-span-7 space-y-6 px-8 py-6">{stepContent}</section>
            <aside className="col-span-5 flex flex-col justify-between bg-background/60 px-6 py-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="size-2 animate-pulse rounded-full bg-primary" />
                    <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Xem trước thẻ hành trình</span>
                  </div>
                  <span className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">Thời gian thực</span>
                </div>
                <LivePreviewCard draft={draft} step={step} />
                {step === 3 && (
                  <div className="flex items-start gap-3 rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-transparent p-3.5">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/20 text-primary">
                      <Sparkles className="size-[18px]" />
                    </div>
                    <div className="space-y-0.5">
                      <h4 className="text-sm font-semibold">Sẵn sàng lưu ký!</h4>
                      <p className="text-xs leading-snug text-muted-foreground">
                        Chuyến đi thứ {journeyStats.destinationsCount + 1} của bạn sẽ được đồng bộ vào Bản đồ và dòng Hành trình lũy kế.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </aside>
          </div>

```

- [ ] **Step 3: Update the footer's opening tag**

Change (originally line 137, now shifted a few lines down after Step 2's edit):
```tsx
          <footer className="relative flex shrink-0 items-center justify-between bg-secondary/40 px-8 py-4">
```
to:
```tsx
          <footer className="relative flex shrink-0 items-center justify-between border-t border-border bg-secondary/40 px-8 py-4">
```

- [ ] **Step 4: Typecheck and lint**

Run:
```bash
npx tsc --noEmit
npm run lint
```
Expected: no errors.

- [ ] **Step 5: Manual visual check**

In the running dev server, open the modal:
- Confirm a visible hairline divider under the header and above the footer, and a vertical divider between the editor column and the preview column.
- Confirm the right (preview) column reads as a darker/distinct panel from the left column.
- Navigate to step 3 and confirm the "Sẵn sàng lưu ký!" panel appears below the live preview card, and disappears again if you go back to step 1 or 2.
- Confirm the "Thời gian thực" badge appears next to "Xem trước thẻ hành trình" at every step.

- [ ] **Step 6: Commit**

```bash
git add components/add-journey/add-journey-wizard.tsx
git commit -m "style: add noir chrome dividers and readiness notice to add-trip modal"
```

---

### Task 3: Photo dropzone — real drag-and-drop + mockup copy

**Files:**
- Modify: `components/add-journey/step-memories.tsx:1-7` (imports)
- Modify: `components/add-journey/step-memories.tsx:12-24` (component start, add drag state + handlers)
- Modify: `components/add-journey/step-memories.tsx:58-91` (photo-count label + upload control)

**Interfaces:**
- Consumes: `addFiles(files: FileList | null)` — already defined in this file (line 25), unchanged.
- Produces: nothing new for other tasks.

- [ ] **Step 1: Update imports**

Change:
```tsx
import { useRef } from "react";
```
to:
```tsx
import { useRef, useState, type DragEvent } from "react";
```

- [ ] **Step 2: Add drag-over state and handlers**

Inside `StepMemories`, right after the `const fileInputRef = useRef<HTMLInputElement>(null);` line, add:

```tsx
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
```

- [ ] **Step 3: Replace the photo-count label and upload control**

Replace:
```tsx
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Ảnh kỷ niệm</h3>
          <span className="text-xs uppercase tracking-wider text-muted-foreground">
            Đã thêm {draft.photos.length}/{MAX_PHOTOS} ảnh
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
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={draft.photos.length >= MAX_PHOTOS}
          className="flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-border bg-muted/30 p-4 text-left transition-colors hover:border-primary/50 hover:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <ImagePlus className="size-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-medium">Chọn ảnh từ thiết bị</span>
            <span className="text-xs text-muted-foreground">
              Có thể chọn nhiều ảnh cùng lúc — ảnh sẽ được tải lên khi bạn lưu chuyến đi
            </span>
          </div>
        </button>
```

with:
```tsx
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
```

Note the "dán liên kết" span is plain text styling (no `onClick`, no href) — it is not wired to any backend, per the spec's explicit decision.

- [ ] **Step 4: Typecheck and lint**

Run:
```bash
npx tsc --noEmit
npm run lint
```
Expected: no errors (in particular, no "unused variable `isDraggingOver`" or missing-dependency warnings).

- [ ] **Step 5: Manual verification of drag-and-drop**

Run `npm run dev`, open the modal, advance to step 3. Confirm:
- Clicking the dropzone still opens the OS file picker and adds selected images (existing behavior preserved).
- Dragging an image file from the desktop over the dropzone highlights it (border turns primary-colored); dropping the file adds it to the thumbnail grid exactly like the click-to-browse path.
- With 15 photos already added, the dropzone is visually disabled and does not accept further drops.

- [ ] **Step 6: Commit**

```bash
git add components/add-journey/step-memories.tsx
git commit -m "feat: add real drag-and-drop to the photo dropzone in add-trip step 3"
```

---

### Task 4: Thumbnail hover polish + story field icon/border

**Files:**
- Modify: `components/add-journey/step-memories.tsx` (imports, thumbnail `Image` block, story `<section>`)

**Interfaces:**
- Consumes: nothing new.
- Produces: nothing new.

- [ ] **Step 1: Add the `Heart` icon import**

Change (as left after Task 3):
```tsx
import { ImagePlus, Lock, Globe, Star, X } from "lucide-react";
```
to:
```tsx
import { ImagePlus, Lock, Globe, Star, X, Heart } from "lucide-react";
```

- [ ] **Step 2: Add hover scale + gradient scrim to thumbnails**

Find:
```tsx
              <div key={photo.id} className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-muted">
                <Image src={photo.previewUrl} alt="" fill unoptimized className="object-cover" />
                {photo.isCover ? (
```
Replace with:
```tsx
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
```

- [ ] **Step 3: Add icon + border/focus styling to the story field**

Find:
```tsx
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium" htmlFor="trip-story">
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
          className="w-full resize-none rounded-2xl bg-muted/50 p-4 text-sm leading-relaxed outline-none ring-primary/40 focus:ring-2"
        />
```
Replace with:
```tsx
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
```

- [ ] **Step 4: Typecheck and lint**

Run:
```bash
npx tsc --noEmit
npm run lint
```
Expected: no errors.

- [ ] **Step 5: Manual visual check**

In the modal's step 3, confirm: hovering a thumbnail scales the image slightly and a dark gradient appears behind the cover/delete badges (badges remain fully legible); the story label now has a small rose-colored heart icon; the textarea shows a visible border that highlights orange on focus.

- [ ] **Step 6: Commit**

```bash
git add components/add-journey/step-memories.tsx
git commit -m "style: polish photo thumbnails and story field in add-trip step 3"
```

---

### Task 5: Rating & privacy — popover cards

**Files:**
- Modify: `components/add-journey/step-memories.tsx` (imports, add module-level rating data, replace the rating/privacy `<div className="grid ...">` block)

**Interfaces:**
- Consumes: `DropdownMenu`, `DropdownMenuTrigger`, `DropdownMenuContent`, `DropdownMenuItem`, `DropdownMenuLabel` from `@/components/ui/dropdown-menu` (existing, currently unused anywhere in the app — this is their first real usage, so the manual verification step below is mandatory, not optional).
- Produces: nothing new for other tasks. `draft.memorableRating` and `draft.privacy` keep their existing types (`number` 0–5, `"public" | "private"`) and are still updated only via `onChange(...)`.

- [ ] **Step 1: Add the remaining icon imports and the DropdownMenu import**

Change (as left after Task 4):
```tsx
import { ImagePlus, Lock, Globe, Star, X, Heart } from "lucide-react";
import { DraftPatch, DraftPhoto, JourneyDraft, makeId } from "@/components/add-journey/journey-draft";
import { cn } from "@/lib/utils";
```
to:
```tsx
import { ImagePlus, Lock, Globe, Star, X, Heart, ChevronRight, Check } from "lucide-react";
import { DraftPatch, DraftPhoto, JourneyDraft, makeId } from "@/components/add-journey/journey-draft";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
```

- [ ] **Step 2: Add rating level data above the component**

Right after the `const MAX_STORY = 500;` line (module scope, before `export function StepMemories`), add:

```tsx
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
```

- [ ] **Step 3: Replace the rating/privacy grid**

Replace the entire block:
```tsx
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <section className="space-y-2.5 rounded-2xl bg-muted/50 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Mức độ đáng nhớ</span>
            {draft.memorableRating === 5 && (
              <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
                Cực kỳ đáng nhớ ✨
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-primary">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`${n} sao`}
                onClick={() => onChange({ memorableRating: n })}
                className="transition-transform hover:scale-110"
              >
                <Star className={cn("size-6", n <= draft.memorableRating ? "fill-primary" : "fill-none text-muted-foreground")} />
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-2.5 rounded-2xl bg-muted/50 p-4">
          <span className="block text-sm font-medium">Ai được xem?</span>
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-background/60 p-1">
            <button
              type="button"
              onClick={() => onChange({ privacy: "public" })}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-sm font-medium transition-colors",
                draft.privacy === "public" ? "bg-card shadow-sm" : "text-muted-foreground",
              )}
            >
              <Globe className="size-4" />
              Công khai
            </button>
            <button
              type="button"
              onClick={() => onChange({ privacy: "private" })}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-sm font-medium transition-colors",
                draft.privacy === "private" ? "bg-card text-entity-shared shadow-sm" : "text-muted-foreground",
              )}
            >
              <Lock className="size-4" />
              Chỉ hai đứa
            </button>
          </div>
        </section>
      </div>
```
with:
```tsx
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
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
```

- [ ] **Step 4: Typecheck and lint**

Run:
```bash
npx tsc --noEmit
npm run lint
```
Expected: no errors (in particular, confirm `DropdownMenuTrigger`'s prop types accept a `className` and plain `children` the way it's used above — if `tsc` complains that `DropdownMenuTrigger` requires a `render` prop instead of children, read `components/ui/dropdown-menu.tsx`'s `MenuPrimitive.Trigger.Props` type and adjust the two trigger usages above to match the actual required API, keeping the same visual content).

- [ ] **Step 5: Manual verification (mandatory — first real usage of this primitive)**

Run `npm run dev`, open the modal, advance to step 3. Confirm:
- Clicking the "Đáng nhớ" card opens a popover listing 5 levels; the row matching the current rating is highlighted with a check mark; clicking a different row updates the star display and label on the card and closes the popover.
- Clicking the "Người xem" card opens a popover with "Mọi người" and "Chỉ hai đứa"; selecting one updates the chip/description on the card and the live preview's lock icon (bottom-right of the preview card, from the existing `LivePreviewCard` reaction bar) and closes the popover.
- Clicking outside either open popover, or pressing `Escape`, closes it without changing the selection.
- Tab/keyboard navigation can open the trigger and move between items (base-ui Menu provides this by default — just confirm it isn't broken by the custom trigger content).

- [ ] **Step 6: Commit**

```bash
git add components/add-journey/step-memories.tsx
git commit -m "feat: replace rating/privacy controls with popover cards in add-trip step 3"
```

---

### Task 6: Live preview card — date chip, location tag, noir polish

**Files:**
- Modify: `components/add-journey/live-preview-card.tsx:8-38` (component start through the image-overlay block)

**Interfaces:**
- Consumes: `JourneyDraft` fields `startDate`, `province`, `photos` (all already present, unchanged shape).
- Produces: `LivePreviewCard({ draft, step }: { draft: JourneyDraft; step: 1 | 2 | 3 })` — same exported signature, still called the same way from `add-journey-wizard.tsx` (Task 2).

- [ ] **Step 1: Compute the trip date label**

Find:
```tsx
  const cover = draft.photos.find((p) => p.isCover) ?? draft.photos[0];

  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
      <div className="relative h-36 w-full bg-muted sm:h-48">
        {cover ? (
          <Image src={cover.previewUrl} alt={draft.placeName || "Ảnh bìa"} fill className="object-cover" unoptimized />
        ) : (
```
Replace with:
```tsx
  const cover = draft.photos.find((p) => p.isCover) ?? draft.photos[0];
  const tripDateLabel = (() => {
    if (!draft.startDate) return null;
    const parsed = new Date(draft.startDate);
    return Number.isNaN(parsed.getTime()) ? null : `Th${parsed.getMonth() + 1}/${parsed.getFullYear()}`;
  })();

  return (
    <div className="group relative overflow-hidden rounded-3xl border border-border bg-card shadow-2xl transition-all duration-300">
      <div className="relative h-36 w-full bg-muted sm:h-48">
        {cover ? (
          <Image
            src={cover.previewUrl}
            alt={draft.placeName || "Ảnh bìa"}
            fill
            className="object-cover transition-transform duration-700 group-hover:scale-105"
            unoptimized
          />
        ) : (
```

- [ ] **Step 2: Add the date chip and bottom location tag**

Find:
```tsx
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold backdrop-blur-md", perspective.bgClass, perspective.textClass)}>
            <Heart className="size-3" fill="currentColor" />
            {perspective.label}
          </span>
          {step === 3 && draft.memorableRating > 0 && (
            <span className="flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-xs font-semibold text-white backdrop-blur-md">
              <Star className="size-3" fill="currentColor" />
              {draft.memorableRating.toFixed(1)}
            </span>
          )}
        </div>
      </div>
```
Replace with:
```tsx
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold backdrop-blur-md", perspective.bgClass, perspective.textClass)}>
              <Heart className="size-3" fill="currentColor" />
              {perspective.label}
            </span>
            {tripDateLabel && (
              <span className="rounded-full bg-black/40 px-2 py-1 text-xs font-medium text-white/80 backdrop-blur-md">{tripDateLabel}</span>
            )}
          </div>
          {step === 3 && draft.memorableRating > 0 && (
            <span className="flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-xs font-semibold text-white backdrop-blur-md">
              <Star className="size-3" fill="currentColor" />
              {draft.memorableRating.toFixed(1)}
            </span>
          )}
        </div>
        {step === 3 && cover && draft.province && (
          <div className="absolute bottom-3 left-4 flex items-center gap-1.5 text-white/90">
            <MapPin className="size-[15px] text-primary" />
            <span className="text-xs font-semibold uppercase tracking-widest">
              {draft.province}
              {subRegion ? ` · ${subRegion}` : ""}
            </span>
          </div>
        )}
      </div>
```

This location tag only shows at step 3 once a cover photo exists (mirroring the mockup, which overlays the tag on a real cover photo); the existing province/sub-region line already rendered in the card body below (lines ~41-45, unchanged) keeps showing at every step so steps 1-2 (no cover photo yet) still show the destination.

- [ ] **Step 3: Typecheck and lint**

Run:
```bash
npx tsc --noEmit
npm run lint
```
Expected: no errors.

- [ ] **Step 4: Manual visual check**

In the modal: on step 1-2 confirm the preview card looks the same as before (no date chip if `startDate` is empty, no bottom location tag since there's no cover photo yet). Fill in a start date on step 1, add a photo on step 3, and confirm the date chip appears next to the "Cùng nhau" badge and the province/region tag appears at the bottom-left of the cover image. Hovering the card should slightly scale the cover image.

- [ ] **Step 5: Commit**

```bash
git add components/add-journey/live-preview-card.tsx
git commit -m "style: add date chip and location tag to add-trip live preview card"
```

---

### Task 7: Final integration pass

**Files:** none (verification only).

**Interfaces:** none.

- [ ] **Step 1: Full typecheck, lint, and production build**

Run:
```bash
npx tsc --noEmit
npm run lint
npm run build
```
Expected: all three succeed with no errors (the build step also catches any server/client component boundary issues the dev server might not surface).

- [ ] **Step 2: End-to-end manual walkthrough**

Run `npm run dev`, open the app, click "Thêm chuyến đi":
1. Step 1: pick a province and enter a place name, enter a start date, click "Tiếp tục".
2. Step 2: add one checklist item, mark it done, click "Tiếp tục".
3. Step 3: drag-and-drop one image onto the dropzone, click-browse to add a second image, set the second as cover, open and select a value in the "Đáng nhớ" popover, open and select "Chỉ hai đứa" in the "Người xem" popover, type a few sentences in the story field.
4. Confirm the live preview card (right column) updates in real time to reflect: cover photo, date chip, province/region tag, rating star chip, story excerpt, privacy lock icon — and that the "Sẵn sàng lưu ký!" panel is visible.
5. Click "Lưu chuyến đi" and confirm the existing save flow still completes successfully (success screen appears) — this proves the `useCreateJourney`/`submitJourney` API integration was not broken by the UI changes.

- [ ] **Step 3: Resize check**

Resize the browser/viewport to a mobile width and confirm the bottom-sheet variant of the wizard still opens and functions (this plan did not change the mobile sheet's structural chrome, but `StepMemories`/`LivePreviewCard` content changes are shared — confirm they don't overflow or break on a narrow screen).

- [ ] **Step 4: Commit (if Step 3 required fixes)**

If step 3 required any fix, commit it now with an accurate message describing the mobile fix. If no fixes were needed, skip this step — there is nothing to commit for a pure verification pass.
