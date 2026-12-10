import { useState } from "react";

import { cn } from "@/lib/utils";
import { CALENDAR_YEAR, MONTHS, calendarDates, formatPeriod } from "@/lib/entries";

/** Entry-period picker that follows the academic calendar: tap a month, then a start date. */
export function PeriodPicker({
  id,
  value,
  onChange,
  invalid = false,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
}) {
  const [month, setMonth] = useState<number | null>(() => {
    const m = /^\d{4}-(\d{2})/.exec(value);
    return m ? Number(m[1]) : null;
  });
  const dates = month === null ? [] : calendarDates(month);
  const chip =
    "h-11 rounded-md border text-sm font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring";
  const idle = "border-input bg-background text-foreground hover:bg-accent";
  const active = "border-primary bg-primary text-primary-foreground";

  return (
    <div
      id={id}
      role="group"
      aria-label="Periode Masuk"
      className={cn("space-y-3 rounded-lg border bg-card p-3", invalid ? "border-destructive" : "border-input")}
    >
      <div>
        <p className="mb-2 text-xs font-medium text-muted-foreground">
          1. Pilih bulan masuk (Kalender Akademik {CALENDAR_YEAR})
        </p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {MONTHS.map((name, i) => (
            <button
              key={name}
              type="button"
              aria-pressed={month === i + 1}
              onClick={() => {
                if (month !== i + 1) {
                  setMonth(i + 1);
                  onChange("");
                }
              }}
              className={cn(chip, month === i + 1 ? active : idle)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      {month !== null && (
        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">
            2. Pilih tanggal masuk di bulan {MONTHS[month - 1]}
          </p>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {dates.map((date) => (
              <button
                key={date}
                type="button"
                aria-pressed={value === date}
                aria-label={formatPeriod(date)}
                onClick={() => onChange(date)}
                className={cn(chip, "text-base", value === date ? active : idle)}
              >
                {Number(date.slice(8))}
              </button>
            ))}
          </div>
        </div>
      )}
      <p className="text-sm" aria-live="polite">
        {value ? (
          <>
            Periode dipilih: <span className="font-semibold text-primary">{formatPeriod(value)}</span>
          </>
        ) : (
          <span className="text-muted-foreground">Belum ada tanggal yang dipilih.</span>
        )}
      </p>
    </div>
  );
}
