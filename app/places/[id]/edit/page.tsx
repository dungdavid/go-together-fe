"use client";

import { use, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  ArrowLeft,
  Camera,
  Check,
  Clock,
  Compass,
  Globe,
  Heart,
  ImageOff,
  Lock,
  Mars,
  Plus,
  Star,
  Trash2,
  UtensilsCrossed,
  Venus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { DatePicker } from "@/components/ui/date-picker";
import { ProvinceCombobox } from "@/components/add-journey/province-combobox";
import CoordinatePickerMap from "@/components/add-journey/coordinate-picker-map-loader";
import {
  usePlace,
  useUpdatePlace,
  useAddChecklistItem,
  useToggleChecklistItem,
  useDeleteChecklistItem,
  useAddFoodItem,
  useDeleteFoodItem,
  useAddPhoto,
  useUpdatePhotoCaption,
  useDeletePhoto,
  writeErrorMessage,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Perspective, Place, Privacy } from "@/lib/types";
import { provinceSubRegion } from "@/lib/vietnam-provinces";
import { cn } from "@/lib/utils";

const PERSPECTIVE_OPTIONS: { value: Perspective; icon: typeof Heart; label: string }[] = [
  { value: "shared", icon: Heart, label: "Cùng nhau" },
  { value: "partnerA", icon: Mars, label: "Bạn trai" },
  { value: "partnerB", icon: Venus, label: "Bạn gái" },
];

function parseCoverPosition(position?: string): { x: number; y: number } {
  const [xStr, yStr] = position?.split(" ") ?? [];
  const x = parseFloat(xStr);
  const y = parseFloat(yStr);
  return { x: Number.isFinite(x) ? x : 50, y: Number.isFinite(y) ? y : 50 };
}

// Styling hook for fields the backend has no column for yet (trip duration,
// an overall rating) — shown disabled and in red so it reads as an obvious
// placeholder, never a value that silently fails to save.
const demoClass = "text-red-500 dark:text-red-400 opacity-80 cursor-not-allowed";

export default function EditPlacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user, token } = useAuth();
  const { data: place, isLoading } = usePlace(id, token);

  if (isLoading || !place) {
    return (
      <div className="px-4 py-6 md:px-8">
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  // The detail page already hides the "Chỉnh sửa" link for non-owners, but a
  // stranger could still reach this URL directly now that public places are
  // viewable by anyone — bounce them back instead of showing a form whose
  // save would just 403.
  if (!user || user.id !== place.userId) {
    router.replace(`/places/${id}`);
    return (
      <div className="px-4 py-6 md:px-8">
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  // Keyed by place.id so the form's useState initializers (which read
  // `place` directly, lazily, on mount) always start from the freshly
  // loaded record instead of needing an effect to sync it in afterwards.
  return <EditPlaceForm key={place.id} id={id} place={place} />;
}

function EditPlaceForm({ id, place }: { id: string; place: Place }) {
  const router = useRouter();
  const { token } = useAuth();

  const updatePlace = useUpdatePlace(token);
  const addChecklistItem = useAddChecklistItem(token);
  const toggleChecklistItem = useToggleChecklistItem(token);
  const deleteChecklistItem = useDeleteChecklistItem(token);
  const addFoodItem = useAddFoodItem(token);
  const deleteFoodItem = useDeleteFoodItem(token);
  const addPhoto = useAddPhoto(token);
  const updatePhotoCaption = useUpdatePhotoCaption(token);
  const deletePhoto = useDeletePhoto(token);

  const [name, setName] = useState(place.name);
  const [province, setProvince] = useState<string | null>(place.region?.split("·")[0].trim() ?? null);
  const [lat, setLat] = useState(place.lat);
  const [lng, setLng] = useState(place.lng);
  const [perspective, setPerspective] = useState<Perspective>(place.perspective);
  const [visitedAt, setVisitedAt] = useState(place.visitedAt?.slice(0, 10) ?? "");
  const [privacy, setPrivacy] = useState<Privacy>(place.privacy);
  const [notes, setNotes] = useState(place.notes ?? "");
  const [newChecklistLabel, setNewChecklistLabel] = useState("");
  const [newFoodName, setNewFoodName] = useState("");
  const [editingCaptionId, setEditingCaptionId] = useState<string | null>(null);
  const [captionDraft, setCaptionDraft] = useState("");
  const [coverPosition, setCoverPosition] = useState(() => parseCoverPosition(place.coverPhotoPosition));

  const coverInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const coverContainerRef = useRef<HTMLDivElement>(null);

  function updateCoverPositionFromPointer(e: React.PointerEvent<HTMLDivElement>) {
    // Skip when the drag/click started on an overlay control (perspective
    // toggle, date input, title field, "Đổi ảnh bìa" button) — otherwise
    // every click on those would also nudge the cover photo position, the
    // same native-event-bubbling trap hit earlier with the map's recenter
    // button.
    if ((e.target as HTMLElement).closest("[data-cover-ui]")) return;
    const rect = coverContainerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setCoverPosition({ x, y });
  }

  function handleSave() {
    const subRegion = province ? provinceSubRegion[province] : undefined;
    updatePlace.mutate(
      {
        id,
        patch: {
          name,
          lat,
          lng,
          region: province ? (subRegion ? `${province} · ${subRegion}` : province) : undefined,
          perspective,
          visitedAt: visitedAt || undefined,
          privacy,
          notes: notes || undefined,
          coverPhotoPosition: `${Math.round(coverPosition.x)}% ${Math.round(coverPosition.y)}%`,
        },
      },
      {
        onSuccess: () => router.push(`/places/${id}`),
        onError: (err) => toast.error(writeErrorMessage(err)),
      },
    );
  }

  async function handleCoverChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const result = await addPhoto.mutateAsync({ placeId: id, file });
    setCoverPosition({ x: 50, y: 50 });
    updatePlace.mutate({ id, patch: { coverPhotoUrl: (result as { url: string }).url, coverPhotoPosition: "50% 50%" } });
  }

  async function handleAddPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    addPhoto.mutate({ placeId: id, file });
  }

  function saveCaption(photoId: string) {
    updatePhotoCaption.mutate({ id: photoId, caption: captionDraft.trim() });
    setEditingCaptionId(null);
  }

  const isSaving = updatePlace.isPending;

  return (
    <div className="pb-24 md:pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-6 md:px-8">
        <button
          type="button"
          onClick={() => router.push(`/places/${id}`)}
          disabled={isSaving}
          className="flex items-center gap-1.5 text-sm font-bold text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ArrowLeft className="size-4" />
          Quay lại chi tiết
        </button>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(`/places/${id}`)}
            disabled={isSaving}
            className="rounded-full bg-muted px-4 py-2 text-sm font-bold text-foreground transition-colors hover:bg-muted/70 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Huỷ thay đổi
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground transition-all hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Check className="size-4" />
            {isSaving ? "Đang lưu..." : "Lưu thay đổi"}
          </button>
        </div>
      </div>

      <div
        ref={coverContainerRef}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("[data-cover-ui]")) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateCoverPositionFromPointer(e);
        }}
        onPointerMove={(e) => {
          if (e.buttons !== 1) return;
          updateCoverPositionFromPointer(e);
        }}
        className="relative mx-4 mt-4 aspect-[16/9] touch-none overflow-hidden rounded-3xl bg-muted shadow-md sm:aspect-[21/9] md:mx-8 cursor-move"
      >
        {place.coverPhotoUrl ? (
          <Image
            src={place.coverPhotoUrl}
            alt={place.name}
            fill
            sizes="100vw"
            className="object-cover"
            style={{ objectPosition: `${coverPosition.x}% ${coverPosition.y}%` }}
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <ImageOff className="size-10" />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/10" />

        <input ref={coverInputRef} type="file" accept="image/*" className="hidden" onChange={handleCoverChange} />
        <div data-cover-ui className="absolute right-4 top-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCoverPosition({ x: 50, y: 50 })}
            className="rounded-full bg-black/55 px-3 py-1.5 text-sm font-bold text-white backdrop-blur-sm transition-colors hover:bg-black/70"
          >
            Đặt lại vị trí
          </button>
          <button
            type="button"
            onClick={() => coverInputRef.current?.click()}
            disabled={addPhoto.isPending}
            className="flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-sm font-bold text-white backdrop-blur-sm transition-colors hover:bg-black/70 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Camera className="size-3.5" />
            {addPhoto.isPending ? "Đang tải..." : "Đổi ảnh bìa"}
          </button>
        </div>

        <div data-cover-ui className="absolute inset-x-4 top-16 flex flex-wrap items-center gap-2 sm:inset-x-6">
          {PERSPECTIVE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setPerspective(option.value)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold backdrop-blur-sm transition-all active:scale-95",
                perspective === option.value ? "bg-primary text-primary-foreground" : "bg-black/45 text-white/80 hover:bg-black/60",
              )}
            >
              <option.icon className="size-3.5" />
              {option.label}
            </button>
          ))}
          <DatePicker
            value={visitedAt}
            onChange={setVisitedAt}
            trigger={({ label }) => (
              <button
                type="button"
                data-cover-ui
                className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1.5 text-sm font-bold text-white/85 backdrop-blur-sm transition-colors hover:bg-black/60"
              >
                <Clock className="size-3.5" />
                {label || "Chọn ngày"}
              </button>
            )}
          />
          <button
            type="button"
            data-cover-ui
            onClick={() => setPrivacy((p) => (p === "private" ? "public" : "private"))}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold backdrop-blur-sm transition-all active:scale-95",
              privacy === "private" ? "bg-primary text-primary-foreground" : "bg-black/45 text-white/80 hover:bg-black/60",
            )}
          >
            {privacy === "private" ? <Lock className="size-3.5" /> : <Globe className="size-3.5" />}
            {privacy === "private" ? "Chỉ hai đứa" : "Công khai"}
          </button>
        </div>

        <div data-cover-ui className="absolute inset-x-4 bottom-4 flex flex-col gap-1.5 sm:inset-x-6 sm:bottom-6">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tên chuyến đi"
            className="w-full max-w-md bg-transparent font-heading text-2xl font-bold text-white placeholder:text-white/50 outline-none"
          />
          <span className={cn("inline-flex w-fit items-center gap-1 rounded-full bg-black/45 px-3 py-1 text-sm font-bold backdrop-blur-sm", demoClass)}>
            <Star className="size-3.5 fill-current" />
            Cực kỳ đáng nhớ
          </span>
        </div>
      </div>
      <p className="px-4 pt-2 text-sm text-muted-foreground md:px-8">Kéo trên ảnh để chỉnh vị trí hiển thị.</p>

      <div className="grid grid-cols-1 gap-4 px-4 pt-6 md:px-8 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-sm">
          <span className="text-sm font-bold">Tỉnh thành</span>
          <ProvinceCombobox value={province} onChange={setProvince} visitedNames={new Set()} />
          <span className="text-sm font-bold">Toạ độ trên bản đồ</span>
          <CoordinatePickerMap lat={lat} lng={lng} province={province} onChange={(nextLat, nextLng) => { setLat(nextLat); setLng(nextLng); }} />
          <p className="text-sm text-muted-foreground">
            {lat.toFixed(4)}°, {lng.toFixed(4)}° · bấm hoặc kéo ghim trên bản đồ để đổi vị trí.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2.5 rounded-3xl bg-card p-4 shadow-sm">
            <span className="flex items-center gap-1.5 text-sm font-bold">
              <UtensilsCrossed className="size-4 text-primary" />
              Món ngon đã thử
            </span>
            <div className="flex flex-wrap gap-1.5">
              {place.foodList.map((food) => (
                <span key={food.id} className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm font-bold text-foreground">
                  {food.name}
                  <button
                    type="button"
                    onClick={() => deleteFoodItem.mutate({ id: food.id })}
                    aria-label={`Xoá ${food.name}`}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <X className="size-3.5" />
                  </button>
                </span>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newFoodName.trim()) return;
                addFoodItem.mutate({ placeId: id, name: newFoodName.trim() });
                setNewFoodName("");
              }}
              className="flex items-center gap-2"
            >
              <input
                value={newFoodName}
                onChange={(e) => setNewFoodName(e.target.value)}
                placeholder="+ Thêm món ngon..."
                className="w-full rounded-xl bg-muted px-3 py-2 text-sm outline-none placeholder:text-muted-foreground"
              />
            </form>
          </div>

          <div className="flex flex-col gap-2.5 rounded-3xl bg-card p-4 shadow-sm">
            <span className="flex items-center gap-1.5 text-sm font-bold">
              <Compass className="size-4 text-primary" />
              Trải nghiệm đã làm
            </span>
            <div className="flex flex-col gap-1.5">
              {place.checklist.map((item) => (
                <div key={item.id} className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2">
                  <button
                    type="button"
                    onClick={() => toggleChecklistItem.mutate({ id: item.id, done: !item.done })}
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded border transition-all",
                      item.done ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40",
                    )}
                  >
                    {item.done && <Check className="size-3.5" />}
                  </button>
                  <span className={cn("flex-1 text-sm font-bold", item.done && "text-muted-foreground line-through")}>{item.label}</span>
                  <button
                    type="button"
                    onClick={() => deleteChecklistItem.mutate({ id: item.id })}
                    aria-label={`Xoá ${item.label}`}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newChecklistLabel.trim()) return;
                addChecklistItem.mutate({ placeId: id, label: newChecklistLabel.trim() });
                setNewChecklistLabel("");
              }}
              className="flex items-center gap-2"
            >
              <input
                value={newChecklistLabel}
                onChange={(e) => setNewChecklistLabel(e.target.value)}
                placeholder="+ Thêm trải nghiệm..."
                className="w-full rounded-xl bg-muted px-3 py-2 text-sm outline-none placeholder:text-muted-foreground"
              />
            </form>
          </div>
        </div>
      </div>

      <div className="px-4 pt-8 md:px-8">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-heading text-lg font-bold">Khoảnh khắc hành trình ({place.photos.length} ảnh)</h2>
            <p className="text-sm text-muted-foreground">Bấm vào chú thích bên dưới mỗi bức ảnh để chỉnh sửa trực tiếp.</p>
          </div>
          <input ref={photoInputRef} type="file" accept="image/*" className="hidden" onChange={handleAddPhoto} />
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            disabled={addPhoto.isPending}
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-muted px-4 py-2 text-sm font-bold transition-colors hover:bg-muted/70 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus className="size-4" />
            {addPhoto.isPending ? "Đang tải..." : "Tải thêm ảnh"}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
          {place.photos.map((photo) => (
            <div key={photo.id} className="flex flex-col gap-2 rounded-xl bg-card p-2.5 shadow-md">
              <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
                <Image src={photo.url} alt={photo.caption ?? place.name} fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover" />
                <button
                  type="button"
                  onClick={() => deletePhoto.mutate({ id: photo.id })}
                  aria-label="Xoá ảnh"
                  className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-black/55 text-white transition-colors hover:bg-destructive"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
              {editingCaptionId === photo.id ? (
                <input
                  autoFocus
                  value={captionDraft}
                  onChange={(e) => setCaptionDraft(e.target.value)}
                  onBlur={() => saveCaption(photo.id)}
                  onKeyDown={(e) => e.key === "Enter" && saveCaption(photo.id)}
                  className="rounded-lg bg-muted px-2 py-1 text-center text-sm outline-none"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCaptionId(photo.id);
                    setCaptionDraft(photo.caption ?? "");
                  }}
                  className="rounded-lg px-2 py-1 text-center text-sm italic text-muted-foreground transition-colors hover:bg-muted"
                >
                  {photo.caption || "+ Thêm chú thích..."}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="px-4 pt-8 md:px-8">
        <div className="flex items-center justify-between rounded-3xl bg-card p-4 shadow-sm">
          <span className="flex items-center gap-1.5 text-sm font-bold">Câu chuyện hành trình</span>
          <span className="text-sm text-muted-foreground">{notes.length} / 500 ký tự</span>
        </div>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value.slice(0, 500))}
          rows={4}
          placeholder="Cảm xúc, thời tiết, hoặc khoảnh khắc bất ngờ nhất..."
          className="mt-2 w-full resize-none rounded-3xl bg-card p-4 text-sm leading-relaxed shadow-sm outline-none transition-all focus:ring-2 focus:ring-primary/40"
        />
      </div>
    </div>
  );
}
