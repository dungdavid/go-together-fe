"use client";

import { ArrowRight, Camera, MapPinned, Play, Ticket } from "lucide-react";
import { VietnamSilhouette } from "@/components/boarding-pass/vietnam-silhouette";
import { LandscapePassCard } from "@/components/boarding-pass/landscape-pass-card";
import { CommunityJourneysSection } from "@/components/landing/community-journeys-section";
import { LandingFooter } from "@/components/landing/landing-footer";
import { buildBoardingPassData } from "@/lib/boarding-pass-data";
import { journeyStats, coverageSplit } from "@/lib/dashboard-data";
import { useAuthModal } from "@/lib/auth-modal-context";

const samplePass = buildBoardingPassData({});

export function LandingPage() {
  const { openLogin, openRegister } = useAuthModal();

  return (
    <div>
      {/* HERO */}
      <section className="flex flex-col items-center gap-6 px-4 pt-14 pb-10 text-center md:px-8 md:pt-20">
        <h1 className="max-w-2xl font-heading text-2xl leading-[1.2] font-bold tracking-tight sm:text-3xl">
          Biến mỗi chuyến đi thành một trang nhật ký của hai người.
        </h1>
        <p className="max-w-lg text-base leading-relaxed text-muted-foreground">
          Đánh dấu bản đồ 63 tỉnh thành, lưu giữ từng khoảnh khắc ẩm thực và xuất tấm Boarding Pass kỷ niệm chỉ
          trong vài giây.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={openRegister}
            className="flex items-center gap-1.5 rounded-full bg-primary-deep px-6 py-3 text-sm font-bold text-white transition-all hover:brightness-110 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring/50"
          >
            Tạo nhật ký đầu tiên
            <ArrowRight className="size-4" />
          </button>
          <button
            type="button"
            onClick={openLogin}
            className="flex items-center gap-1.5 rounded-full bg-muted px-6 py-3 text-sm font-bold text-foreground transition-colors hover:bg-muted/70"
          >
            <Play className="size-4" />
            Khám phá chuyến đi mẫu
          </button>
        </div>
      </section>

      {/* MAP + BOARDING PASS PREVIEW */}
      <section id="boarding-pass" className="grid grid-cols-1 gap-4 px-4 pb-16 md:grid-cols-2 md:px-8">
        <div className="flex flex-col gap-5 rounded-3xl bg-foreground p-5 text-background sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-sm font-bold">
              <MapPinned className="size-3.5 text-primary" />
              Bản đồ 63 tỉnh thành
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <LegendPill colorClass="bg-entity-shared" label={`Cùng nhau (${coverageSplit.shared})`} />
              <LegendPill colorClass="bg-entity-partner-a" label={`Bạn trai (${coverageSplit.partnerA})`} />
              <LegendPill colorClass="bg-entity-partner-b" label={`Bạn gái (${coverageSplit.partnerB})`} />
            </div>
          </div>
          <div className="flex items-center justify-center py-2">
            <VietnamSilhouette accentColor="#FF5A3C" className="h-44 w-auto sm:h-52" />
          </div>
          <span className="text-sm text-background/70">
            {journeyStats.provincesVisited}/{journeyStats.provincesTotal} tỉnh thành ·{" "}
            {journeyStats.totalDistanceKm.toLocaleString("vi-VN")} km
          </span>
        </div>

        <LandscapePassCard
          data={samplePass}
          theme="noir"
          layers={{ footprintMap: true, regionStats: true, featuredBadge: false, coverPhoto: false }}
        />
      </section>

      {/* FEATURES */}
      <section id="tinh-nang" className="grid grid-cols-1 gap-4 px-4 pb-16 sm:grid-cols-3 md:px-8">
        <FeatureCard
          icon={MapPinned}
          title="Đánh dấu 63 tỉnh thành"
          description="Bản đồ riêng tư theo góc nhìn Cùng nhau / Bạn trai / Bạn gái."
        />
        <FeatureCard
          icon={Camera}
          title="Lưu ẩm thực & khoảnh khắc"
          description="Ghi chú món ngon, địa điểm, và album ảnh Polaroid."
        />
        <FeatureCard
          icon={Ticket}
          title="Xuất Boarding Pass & Story"
          description="Chia sẻ kỷ niệm đẹp mắt chỉ với 1 chạm."
        />
      </section>

      {/* COMMUNITY JOURNEYS */}
      <section id="kham-pha">
        <CommunityJourneysSection />
      </section>

      {/* FINAL CTA */}
      <section className="mx-4 mb-16 rounded-3xl bg-foreground px-4 py-16 text-center text-background md:mx-8 md:px-8">
        <h2 className="mx-auto max-w-lg font-heading text-2xl leading-snug font-bold tracking-tight sm:text-2xl">
          Sẵn sàng lưu giữ hành trình của riêng bạn?
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm text-background/70">
          Bắt đầu cuốn nhật ký đầu tiên ngay hôm nay. Miễn phí, riêng tư và luôn đồng hành cùng hai bạn.
        </p>
        <button
          type="button"
          onClick={openRegister}
          className="mt-8 inline-block rounded-full bg-primary-deep px-7 py-3.5 text-sm font-bold text-white transition-all hover:brightness-110 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background/50"
        >
          Tạo tài khoản miễn phí
        </button>
      </section>

      <LandingFooter />
    </div>
  );
}

function LegendPill({ colorClass, label }: { colorClass: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 rounded-full bg-background/10 px-2.5 py-1 text-sm font-bold">
      <span className={`size-1.5 rounded-full ${colorClass}`} />
      {label}
    </span>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-card p-4 shadow-sm">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="size-5" />
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-bold">{title}</span>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}
