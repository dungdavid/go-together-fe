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
