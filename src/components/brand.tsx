import { GraduationCap } from "lucide-react";

import { INSTITUTION_LOCATION, INSTITUTION_NAME } from "@/lib/entries";

export function Brand({ subtitle }: { subtitle: string }) {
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
