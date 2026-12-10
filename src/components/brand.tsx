import { GraduationCap } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { INSTITUTION_LOCATION, INSTITUTION_NAME } from "@/lib/entries";
import { cn } from "@/lib/utils";

/** `framed` shows the name inside a navy panel with a double gold frame, certificate style. */
export function Brand({ subtitle, framed = false }: { subtitle: string; framed?: boolean }) {
  if (framed) {
    return (
      <div className="brand-shine rounded-2xl border border-gold bg-primary p-1.5 shadow-lg shadow-primary/20">
        <div className="rounded-xl border border-gold/60 px-4 py-6 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full border border-gold/70 text-gold">
            <GraduationCap className="size-6" aria-hidden />
          </span>
          <p className="mt-3 font-display text-[17px] leading-tight font-semibold text-balance text-primary-foreground sm:text-2xl sm:tracking-wide">
            {INSTITUTION_NAME}
          </p>
          <p className="mt-1 text-xs font-semibold tracking-[0.24em] text-gold">
            {INSTITUTION_LOCATION}
          </p>
          <div className="mx-auto mt-3 flex max-w-56 items-center gap-3" aria-hidden>
            <span className="h-px flex-1 bg-gold/50" />
            <span className="size-1.5 rotate-45 bg-gold" />
            <span className="h-px flex-1 bg-gold/50" />
          </div>
          <p className="mt-3 text-[11px] font-medium tracking-[0.2em] text-primary-foreground/75 uppercase">
            {subtitle}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-gold">
        <GraduationCap className="size-6" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="font-display text-lg leading-tight font-semibold tracking-wide text-foreground">
          {INSTITUTION_NAME}
        </p>
        <p className="text-xs font-semibold tracking-[0.18em] text-foreground">
          {INSTITUTION_LOCATION}
        </p>
        <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
          {subtitle}
        </p>
      </div>
    </div>
  );
}

/**
 * The framed panel, plus a small copy that settles into the top-left corner once the panel
 * has scrolled out of view.
 */
export function ShrinkingBrand({ subtitle }: { subtitle: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setCompact(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={ref} className={cn("transition-opacity duration-500", compact && "opacity-0")}>
        <Brand subtitle={subtitle} framed />
      </div>
      <div
        aria-hidden
        data-testid="brand-chip"
        data-compact={compact}
        className={cn(
          "fixed top-3 left-3 z-40 flex origin-top-left items-center gap-2 rounded-xl border border-gold bg-primary py-1.5 pr-3 pl-1.5 shadow-lg shadow-primary/30 transition-all duration-500 ease-out motion-reduce:transition-none",
          compact
            ? "translate-y-0 scale-100 opacity-100"
            : "pointer-events-none translate-y-6 scale-[1.7] opacity-0",
        )}
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-gold/70 text-gold">
          <GraduationCap className="size-4" />
        </span>
        <span className="leading-tight">
          <span className="block font-display text-[11px] font-semibold text-primary-foreground">
            {INSTITUTION_NAME}
          </span>
          <span className="block text-[8px] font-semibold tracking-[0.2em] text-gold">
            {INSTITUTION_LOCATION}
          </span>
        </span>
      </div>
    </>
  );
}
