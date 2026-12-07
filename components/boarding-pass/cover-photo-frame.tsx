import { cn } from "@/lib/utils";
import { ThemeStyle } from "@/components/boarding-pass/theme-styles";

/**
 * Shows the cover photo in full — never cropped.
 *
 * The frame keeps a fixed aspect ratio so the pass layout stays predictable, the
 * photo itself is `object-contain` so nothing is cut off, and a blurred, scaled-up
 * copy of the same photo fills the leftover space instead of empty letterbox bars.
 * Cover photos can be portrait or landscape, so the fill has to work for both.
 */
export function CoverPhotoFrame({
  src,
  style,
  className,
}: {
  src: string;
  style: ThemeStyle;
  className?: string;
}) {
  return (
    <div
      className={cn("relative w-full overflow-hidden rounded-xl border", className)}
      style={{ borderColor: style.borderColor, backgroundColor: "rgba(0,0,0,0.35)" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        aria-hidden
        className="absolute inset-0 size-full scale-125 object-cover blur-xl"
        crossOrigin="anonymous"
      />
      <div className="absolute inset-0" style={{ backgroundColor: "rgba(0,0,0,0.35)" }} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        className="relative size-full object-contain"
        crossOrigin="anonymous"
      />
    </div>
  );
}
