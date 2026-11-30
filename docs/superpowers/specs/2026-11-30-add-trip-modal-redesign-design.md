# Add Trip Modal — Cinematic Bento Noir Restyle

## Context

The "Thêm chuyến đi" modal (`components/add-journey/add-journey-wizard.tsx` and its
step components) is a working 3-step wizard (Điểm đến → Trải nghiệm → Kỷ niệm) backed
by `useCreateJourney` / `submitJourney` (`lib/api.ts`) and Cloudinary photo upload
(`lib/cloudinary.ts`). A new visual mockup (`stitch_travel_journal_passport_app (2)/code.html`
+ `DESIGN.md`, "Cinematic Bento Noir") was provided for Step 3 ("Kỷ niệm") including the
shared modal chrome (header, stepper, footer).

The app's dark theme tokens (`app/globals.css` `.dark` block) already closely match the
mockup's palette (`--card:#18181B`, `--background:#09090B`, `--border:rgba(255,255,255,.08)`,
`--entity-shared:#FB7185`, `--entity-partner-a:#38BDF8`), so no new design tokens are needed.
The site recently and intentionally switched to Roboto Mono site-wide — that stays.

## Decisions (confirmed with user)

- **Scope:** Only Step 3 ("Kỷ niệm") content + shared modal chrome (header/stepper/footer/
  live preview). Step 1 (`step-destination.tsx`) and Step 2 (`step-experiences.tsx`) content
  are NOT redesigned.
- **Typography:** Keep Roboto Mono site-wide. Adopt the mockup's layout/color/spacing/shape
  language only — do not load Playfair Display or Inter.
- **Photo upload:** Implement real drag-and-drop (not just restyled click-to-browse). The
  "paste Google Photos/Imgur link" affordance is visual only — no backend support exists, so
  it must not be wired to fake behavior.
- **No backend/API changes.** `journey-draft.ts`, `lib/api.ts`, `lib/cloudinary.ts` are
  untouched. All new UI reads/writes go through the existing `draft` state and
  `onChange`/`patchDraft` callbacks.

## Files touched

- `components/add-journey/stepper-pills.tsx`
- `components/add-journey/add-journey-wizard.tsx` (desktop chrome only; mobile bottom sheet
  layout unchanged — no mobile mockup was provided)
- `components/add-journey/step-memories.tsx`
- `components/add-journey/live-preview-card.tsx`
- New: a small rating/privacy popover subcomponent (co-located in `step-memories.tsx` unless
  it grows large enough to warrant its own file)

## Design

### 1. Stepper pills (`stepper-pills.tsx`)

- Completed step: dark pill (`bg-secondary`/zinc tone), check icon colored with
  `text-entity-partner-a` (sky blue, matches mockup's `#38BDF8`), label dimmed.
- Active step: existing gradient pill (`from-primary to-entity-shared`), but swap the leading
  icon for a plain pulsing white dot (`size-2 rounded-full bg-white animate-pulse`) to match
  the mockup, label `font-semibold tracking-wide`.
- Upcoming step: unchanged (dim dot + label).

### 2. Modal chrome (`add-journey-wizard.tsx`, desktop branch only)

- Add `border-b border-white/10` under the header block (separating header from body).
- Change the two-column body grid to include `divide-x divide-white/10` between the editor
  column and the preview aside.
- Add `border-t border-white/10` above the footer (on top of existing `bg-secondary/40`).
- Darken the aside panel background relative to the editor column (e.g. `bg-background/60`
  instead of `bg-muted/30`) so the two columns read as distinct noir surfaces.
- In the aside header row, add a "Thời gian thực" pill badge (small, muted) next to the
  existing "Xem trước thẻ hành trình" label + pulsing dot indicator.
- Below `<LivePreviewCard>`, when `step === 3`, render a "Sẵn sàng lưu ký!" notice panel
  (icon + heading + one line of body copy referencing `journeyStats.destinationsCount + 1`,
  the same number already used in `headerEyebrow`). Purely presentational, no new data deps.

### 3. `step-memories.tsx` — photo dropzone

- Redesign the dropzone visually to match the mockup: icon chip in a soft rounded box that
  gains a glow on hover, two-line copy ("Kéo thả ảnh vào đây hoặc **dán liên kết** Google
  Photos / Imgur" — the "dán liên kết" phrase is styled as an accent but is NOT a clickable
  control since there's no backend for it), support line listing formats/limits.
- Add real HTML5 drag-and-drop: track a `isDraggingOver` boolean via
  `onDragEnter`/`onDragOver`/`onDragLeave`/`onDrop` on the dropzone container, call
  `e.preventDefault()` on dragover/drop, and feed `e.dataTransfer.files` into the existing
  `addFiles()` function. Clicking the dropzone still opens the hidden file input as before.
- Thumbnail grid: add `group-hover:scale-105` image transform and a top-to-bottom gradient
  scrim (`bg-gradient-to-t from-black/50 via-transparent to-transparent`) over each thumbnail,
  on top of the existing cover badge / delete button / `isCover` logic (unchanged).

### 4. `step-memories.tsx` — story field

- Add a small heart icon (`text-entity-shared`) before the "Câu chuyện hành trình" label.
- Textarea gets a visible border (`border border-border`), focus ring/border using
  `focus:border-primary focus:ring-1 focus:ring-primary/40`, and `shadow-inner`. Existing
  `value`/`onChange`/`maxLength` binding and character counter are unchanged.

### 5. `step-memories.tsx` — rating & privacy → popover cards

Replace the two `<section>` blocks (star buttons, public/private toggle) with two button-
triggered popovers built on the existing `components/ui/dropdown-menu.tsx` (base-ui Menu)
primitives — chosen over a CSS hover-only trick so it works on touch/mobile and is keyboard
accessible:

- **"Đáng nhớ" card:** trigger button shows the current rating as filled stars + a text label
  (e.g. "Cực kỳ đáng nhớ"). Opening it shows 5 rows (1★ Bình thường … 5★ Cực kỳ đáng nhớ); the
  row matching `draft.memorableRating` is highlighted with a check. Selecting a row calls
  `onChange({ memorableRating: n })` and closes the menu (existing data shape, 0 stays
  "unset").
- **"Người xem" card:** trigger button shows the current privacy as an icon + label chip
  (`Lock`/"Chỉ hai đứa" or `Globe`/"Công khai"). Opening it shows 2 rows with a one-line
  description each; selected row has a check. Selecting calls `onChange({ privacy })`.

No new fields; both still read/write `draft.memorableRating` and `draft.privacy` exactly as
today.

### 6. `live-preview-card.tsx`

- Add a date chip next to the existing perspective badge, derived from `draft.startDate`
  (format "Th{M}/{YYYY}"; omitted if `startDate` is empty — no new required field).
- Add a location tag at the bottom-left of the cover image area: province + `subRegion`
  (reusing the existing `provinceSubRegion` lookup already imported in this file).
- Minor border/shadow polish to match the noir card treatment (no structural change to the
  checklist/story/photo-reel/reaction-bar sections already implemented).

## Out of scope / explicitly not doing

- No changes to Step 1 or Step 2 content.
- No global theme, color-token, or font changes.
- No backend endpoint for pasted photo links — the UI affordance is visual only.
- No changes to the mobile bottom-sheet layout structure in `add-journey-wizard.tsx` (shared
  subcomponents like `StepMemories`/`LivePreviewCard` will visually update there too, but the
  sheet chrome itself is untouched since no mobile mockup was provided).
