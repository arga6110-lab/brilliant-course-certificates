import { GraduationCap } from "lucide-react";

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
