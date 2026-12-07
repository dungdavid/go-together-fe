import { Compass } from "lucide-react";

const FOOTER_LINKS = ["Về chúng mình", "Điều khoản", "Bảo mật", "Liên hệ"];

export function LandingFooter() {
  return (
    <footer className="flex flex-col items-center justify-between gap-4 bg-secondary/40 px-4 py-8 text-sm sm:flex-row md:px-8">
      <div className="flex items-center gap-2">
        <Compass className="size-5 text-primary" />
        <span className="font-heading text-base tracking-tight">Go Together</span>
        <span className="text-muted-foreground">· Lưu giữ hành trình của hai người</span>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-muted-foreground">
        {FOOTER_LINKS.map((link) => (
          <span key={link}>{link}</span>
        ))}
      </div>
    </footer>
  );
}
