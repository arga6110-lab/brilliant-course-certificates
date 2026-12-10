import { z } from "zod";

import type { Tables } from "@/integrations/supabase/types";

export const INSTITUTION_NAME = "BRILLIANT ENGLISH COURSE";
export const INSTITUTION_LOCATION = "KAMPUNG INGGRIS PARE";

export type Entry = Tables<"certificate_entries">;

const collapseSpaces = (value: string) => value.replace(/\s+/g, " ");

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
  class_name: z.string().min(1, "Nama kelas wajib dipilih"),
  entry_period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Periode masuk wajib dipilih"),
});

export type EntryInput = z.infer<typeof entrySchema>;

const MONTHS = [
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

/** "2026-01" -> "Januari 2026" */
export function formatPeriod(period: string): string {
  const [year, month] = period.split("-");
  const name = MONTHS[Number(month) - 1];
  return name && year ? `${name} ${year}` : period;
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

/** Entry periods offered on the member form: 3 months ahead down to 36 months back. */
export function periodOptions(now: Date): string[] {
  const options: string[] = [];
  for (let offset = 3; offset >= -36; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    options.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return options;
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
