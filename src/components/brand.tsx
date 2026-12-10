import { GraduationCap } from "lucide-react";
import { useEffect, useRef } from "react";

import { Reveal } from "@/components/reveal";
import { INSTITUTION_LOCATION, INSTITUTION_NAME } from "@/lib/entries";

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
 * The framed panel, plus a slim bar pinned to the top edge once the panel has scrolled out
 * of view.
 */
export function ShrinkingBrand({ subtitle }: { subtitle: string }) {
  const outerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  // Tied to the scroll position rather than a timed transition, so the panel shrinks and the
  // bar slides in exactly as far as the page has moved.
  useEffect(() => {
    const outer = outerRef.current;
    const panel = panelRef.current;
    const bar = barRef.current;
    if (!outer || !panel || !bar) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;

    const update = () => {
      frame = 0;
      const rect = outer.getBoundingClientRect();
      const distance = Math.max(rect.top + window.scrollY + rect.height - bar.offsetHeight, 1);
      const progress = Math.min(Math.max(window.scrollY / distance, 0), 1);
      const barIn = Math.min(Math.max((progress - 0.5) / 0.5, 0), 1);
      panel.style.opacity = String(1 - progress);
      panel.style.transform = still ? "none" : `scale(${1 - 0.25 * progress})`;
      bar.style.opacity = String(barIn);
      bar.style.transform = still && barIn > 0 ? "none" : `translateY(${(barIn - 1) * 100}%)`;
      bar.dataset["compact"] = String(progress >= 1);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      <Reveal>
        <div ref={outerRef}>
          <div ref={panelRef} className="origin-top will-change-transform">
            <Brand subtitle={subtitle} framed />
          </div>
        </div>
      </Reveal>
      <div
        ref={barRef}
        aria-hidden
        data-testid="brand-chip"
        data-compact="false"
        style={{ opacity: 0, transform: "translateY(-100%)" }}
        className="fixed inset-x-0 top-0 z-40 border-b border-gold bg-primary shadow-md shadow-primary/25 will-change-transform"
      >
        <div className="flex w-full items-center gap-2.5 px-3 py-2 sm:px-4">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-gold/70 text-gold">
            <GraduationCap className="size-4" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-display text-sm font-semibold text-primary-foreground">
              {INSTITUTION_NAME}
            </span>
            <span className="block truncate text-[9px] font-semibold tracking-[0.22em] text-gold">
              {INSTITUTION_LOCATION}
            </span>
          </span>
        </div>
      </div>
    </>
  );
}
