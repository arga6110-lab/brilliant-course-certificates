import { z } from "zod";

import type { Tables } from "@/integrations/supabase/types";

export const INSTITUTION_NAME = "BRILLIANT ENGLISH COURSE";
export const INSTITUTION_LOCATION = "KAMPUNG INGGRIS PARE";

export type Entry = Tables<"certificate_entries">;

const collapseSpaces = (value: string) => value.replace(/\s+/g, " ");

/** Year of the academic calendar below; replace both when the course publishes a new one. */
export const CALENDAR_YEAR = 2026;

/** Class start dates per month (January first), from the course's academic calendar. */
const CALENDAR_DAYS: number[][] = [
  [5, 10, 12, 19, 25, 26],
  [2, 10, 16, 23, 25],
  [2, 10, 26, 30],
  [6, 10, 13, 20, 25, 27],
  [4, 10, 11, 18, 25],
  [1, 8, 10, 15, 22, 25, 29],
  [1, 6, 10, 13, 20, 25, 27, 31],
  [3, 10, 17, 18, 24, 25, 31],
  [7, 10, 14, 21, 25, 28],
  [5, 10, 12, 19, 25, 26],
  [2, 10, 16, 23, 25, 30],
  [7, 10, 14, 18, 21, 25, 28],
];

const pad = (n: number) => String(n).padStart(2, "0");

/** Start dates of a month (1-12) as "YYYY-MM-DD". */
export function calendarDates(month: number): string[] {
  return (CALENDAR_DAYS[month - 1] ?? []).map((day) => `${CALENDAR_YEAR}-${pad(month)}-${pad(day)}`);
}

export function isCalendarDate(value: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return !!m && Number(m[1]) === CALENDAR_YEAR && calendarDates(Number(m[2])).includes(value);
}

/** Program levels a member can pick, in the order shown. */
export const PROGRAM_LEVELS = ["Pre Basic", "Basic", "Pre Intermediate"] as const;
const isProgramLevel = (v: string) => (PROGRAM_LEVELS as readonly string[]).includes(v);

export const entrySchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(1, "Nama lengkap wajib diisi")
    .max(120, "Nama lengkap maksimal 120 karakter")
    .transform(collapseSpaces),
  receipt_number: z
    .string()
    .trim()
    .min(1, "Nomor kwitansi wajib diisi")
    .max(50, "Nomor kwitansi maksimal 50 karakter"),
  birth_place: z
    .string()
    .trim()
    .min(1, "Tempat lahir wajib diisi")
    .max(80, "Tempat lahir maksimal 80 karakter")
    .transform(collapseSpaces),
  birth_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal lahir wajib diisi"),
  class_name: z
    .string()
    .trim()
    .min(1, "Nama kelas wajib diisi")
    .max(60, "Nama kelas maksimal 60 karakter")
    .transform(collapseSpaces),
  program_level: z.string().refine(isProgramLevel, "Level program wajib dipilih"),
  entry_period: z.string().refine(isCalendarDate, "Periode masuk wajib dipilih dari kalender akademik"),
});

/**
 * Admin edit: a row saved before the academic calendar keeps its old month-only period,
 * and a row saved before levels existed may keep its level empty.
 */
export function entryEditSchema(originalPeriod: string, originalLevel: string | null) {
  return entrySchema.extend({
    program_level: z
      .string()
      .refine((v) => isProgramLevel(v) || (v === "" && !originalLevel), "Level program wajib dipilih"),
    entry_period: z
      .string()
      .refine(
        (v) => isCalendarDate(v) || (v !== "" && v === originalPeriod),
        "Periode masuk wajib dipilih dari kalender akademik",
      ),
  });
}

/** Members type the class name freely; the dashboard groups spellings that differ only in case or spacing. */
export function classKey(name: string): string {
  return collapseSpaces(name.trim()).toLowerCase();
}

export type EntryGroup = {
  /** Class and level together, e.g. "serawai|Basic". */
  key: string;
  classKey: string;
  className: string;
  level: string | null;
  /** "SERAWAI · Basic" */
  label: string;
  rows: Entry[];
};

/**
 * Dashboard grouping rule: members with the same class name (ignoring case and spacing)
 * and the same program level sit together; a different level is a separate group.
 */
export function groupEntries(entries: Entry[]): EntryGroup[] {
  const map = new Map<string, EntryGroup>();
  for (const e of entries) {
    const ck = classKey(e.class_name);
    const key = `${ck}|${e.program_level ?? ""}`;
    let group = map.get(key);
    if (!group) {
      group = {
        key,
        classKey: ck,
        className: e.class_name,
        level: e.program_level,
        label: `${e.class_name} · ${e.program_level ?? "Tanpa level"}`,
        rows: [],
      };
      map.set(key, group);
    }
    group.rows.push(e);
  }
  const levelOrder = (level: string | null) => {
    const i = (PROGRAM_LEVELS as readonly string[]).indexOf(level ?? "");
    return i === -1 ? PROGRAM_LEVELS.length : i;
  };
  return [...map.values()].sort(
    (a, b) =>
      a.classKey.localeCompare(b.classKey, "id", { numeric: true }) ||
      levelOrder(a.level) - levelOrder(b.level),
  );
}

export type EntryInput = z.infer<typeof entrySchema>;

export const MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

/** "2026-01-05" -> "5 Januari 2026"; a month-only period "2026-01" -> "Januari 2026" */
export function formatPeriod(period: string): string {
  const [year, month, day] = period.split("-");
  const name = MONTHS[Number(month) - 1];
  if (!name || !year) return period;
  return day ? `${Number(day)} ${name} ${year}` : `${name} ${year}`;
}

/** "2001-05-17" -> "17 Mei 2001" */
export function formatBirthDate(date: string): string {
  const [year, month, day] = date.split("-");
  const name = MONTHS[Number(month) - 1];
  return name && year && day ? `${Number(day)} ${name} ${year}` : date;
}

export function formatTTL(place: string, date: string): string {
  return `${place}, ${formatBirthDate(date)}`;
}

export const SCORE_FIELDS = ["listening", "speaking", "reading", "writing", "final_score"] as const;
export type ScoreField = (typeof SCORE_FIELDS)[number];
export type Scores = Record<ScoreField, number | null>;

export const SCORE_LABELS: Record<ScoreField, string> = {
  listening: "Listening",
  speaking: "Speaking",
  reading: "Reading",
  writing: "Writing",
  final_score: "Nilai Akhir",
};

/** Parses what the admin typed. Empty -> null; anything outside 0-100 -> "invalid". */
export function parseScore(raw: string): number | null | "invalid" {
  const text = raw.trim().replace(",", ".");
  if (text === "") return null;
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(text)) return "invalid";
  const value = Number(text);
  return value >= 0 && value <= 100 ? value : "invalid";
}

/**
 * Nilai Akhir rule: a typed final score is kept; when it is left empty and all four
 * skills are filled, it becomes their average rounded to two decimals.
 */
export function resolveFinalScore(scores: Scores): number | null {
  if (scores.final_score !== null) return scores.final_score;
  const { listening, speaking, reading, writing } = scores;
  if (listening === null || speaking === null || reading === null || writing === null) return null;
  return Math.round(((listening + speaking + reading + writing) / 4) * 100) / 100;
}

export type ExportCell = string | number | null;

export const EXPORT_HEADERS = [
  "No",
  "Nama Lengkap",
  "No. Kwitansi",
  "Tempat Lahir",
  "Tanggal Lahir",
  "TTL",
  "Nama Kelas",
  "Level Program",
  "Periode Masuk",
  "Listening",
  "Speaking",
  "Reading",
  "Writing",
  "Nilai Akhir",
];

export function exportRows(entries: Entry[]): ExportCell[][] {
  return entries.map((e, i) => [
    i + 1,
    e.full_name,
    e.receipt_number,
    e.birth_place,
    formatBirthDate(e.birth_date),
    formatTTL(e.birth_place, e.birth_date),
    e.class_name,
    e.program_level,
    formatPeriod(e.entry_period),
    e.listening,
    e.speaking,
    e.reading,
    e.writing,
    e.final_score,
  ]);
}

function csvCell(cell: ExportCell): string {
  if (cell === null) return "";
  let text = String(cell);
  // Neutralise spreadsheet formulas typed into a public form.
  if (typeof cell === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function buildCsv(entries: Entry[]): string {
  const lines = [EXPORT_HEADERS, ...exportRows(entries)].map((row) => row.map(csvCell).join(","));
  // BOM so Excel reads UTF-8 names correctly.
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}
