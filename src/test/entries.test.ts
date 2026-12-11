import { describe, expect, it } from "vitest";

import { buildCsv, calendarDates, classKey, entryEditSchema, entrySchema, formatPeriod, groupEntries, PROGRAM_LEVELS, parseScore, resolveFinalScore, type Entry } from "@/lib/entries";

const valid = {
  full_name: "  Siti   Nurhaliza ",
  receipt_number: "KW-00123",
  birth_place: "Bandung",
  birth_date: "2001-05-17",
  class_name: "Kelas A",
  program_level: "Basic",
  entry_period: "2026-01-05",
};

describe("member form rules", () => {
  it("keeps the member's capitalisation and tidies spaces in the name", () => {
    expect(entrySchema.parse(valid).full_name).toBe("Siti Nurhaliza");
  });

  it.each(["full_name", "receipt_number", "birth_place", "birth_date", "class_name", "program_level", "entry_period"])(
    "requires %s",
    (field) => {
      expect(entrySchema.safeParse({ ...valid, [field]: "" }).success).toBe(false);
    },
  );
});

describe("class name typed by the member", () => {
  it("accepts any typed class name and tidies its spaces", () => {
    expect(entrySchema.parse({ ...valid, class_name: "  TOEFL   Camp 2 " }).class_name).toBe("TOEFL Camp 2");
    expect(entrySchema.safeParse({ ...valid, class_name: "   " }).success).toBe(false);
    expect(entrySchema.safeParse({ ...valid, class_name: "x".repeat(61) }).success).toBe(false);
  });

  it("groups spellings that differ only in case or spacing", () => {
    expect(classKey(" kelas  a ")).toBe(classKey("Kelas A"));
    expect(classKey("Kelas A")).not.toBe(classKey("Kelas B"));
  });
});

describe("program level", () => {
  it("offers Pre Basic, Basic and Pre Intermediate, and nothing else", () => {
    expect([...PROGRAM_LEVELS]).toEqual(["Pre Basic", "Basic", "Pre Intermediate"]);
    for (const level of PROGRAM_LEVELS) {
      expect(entrySchema.safeParse({ ...valid, program_level: level }).success).toBe(true);
    }
    expect(entrySchema.safeParse({ ...valid, program_level: "Advanced" }).success).toBe(false);
  });

  it("lets an admin leave the level empty only on a row that never had one", () => {
    expect(entryEditSchema("2026-01-05", null).safeParse({ ...valid, program_level: "" }).success).toBe(true);
    expect(entryEditSchema("2026-01-05", "Basic").safeParse({ ...valid, program_level: "" }).success).toBe(false);
  });
});

describe("tutor scores", () => {
  it("accepts 0-100 and rejects anything else", () => {
    expect(parseScore("")).toBeNull();
    expect(parseScore("87,5")).toBe(87.5);
    expect(parseScore("100")).toBe(100);
    expect(parseScore("101")).toBe("invalid");
    expect(parseScore("abc")).toBe("invalid");
  });

  it("averages the four skills when Nilai Akhir is left empty", () => {
    const base = { listening: 80, speaking: 85, reading: 90, writing: 76, final_score: null };
    expect(resolveFinalScore(base)).toBe(82.75);
    expect(resolveFinalScore({ ...base, final_score: 88 })).toBe(88);
    expect(resolveFinalScore({ ...base, writing: null })).toBeNull();
  });
});

describe("CSV export", () => {
  it("quotes commas and neutralises formulas", () => {
    const entry: Entry = {
      id: "1",
      full_name: "=HYPERLINK(1)",
      receipt_number: "KW-1",
      birth_place: "Kota Baru, Jambi",
      birth_date: "2001-05-17",
      class_name: "Kelas A",
      program_level: "Pre Basic",
      entry_period: "2026-01",
      listening: 80,
      speaking: null,
      reading: null,
      writing: null,
      final_score: null,
      created_at: "",
      updated_at: "",
    };
    const row = buildCsv([entry]).split("\r\n")[1];
    expect(row).toBe(
      `1,'=HYPERLINK(1),KW-1,"Kota Baru, Jambi",17 Mei 2001,"Kota Baru, Jambi, 17 Mei 2001",Kelas A,Pre Basic,Januari 2026,80,,,,`,
    );
  });
});

describe("academic calendar", () => {
  it("offers the start dates printed on the 2026 calendar", () => {
    expect(calendarDates(3)).toEqual(["2026-03-02", "2026-03-10", "2026-03-26", "2026-03-30"]);
    expect(calendarDates(7).map((d) => Number(d.slice(8)))).toEqual([1, 6, 10, 13, 20, 25, 27, 31]);
    expect(calendarDates(12).map((d) => Number(d.slice(8)))).toEqual([7, 10, 14, 18, 21, 25, 28]);
  });

  it("rejects a period that is not a calendar start date", () => {
    expect(entrySchema.safeParse({ ...valid, entry_period: "2026-03-17" }).success).toBe(false);
    expect(entrySchema.safeParse({ ...valid, entry_period: "2026-01" }).success).toBe(false);
    expect(entrySchema.safeParse({ ...valid, entry_period: "2026-03-26" }).success).toBe(true);
  });

  it("lets an admin keep an old month-only period when editing", () => {
    expect(entryEditSchema("2026-01", "Basic").safeParse({ ...valid, entry_period: "2026-01" }).success).toBe(true);
    expect(entryEditSchema("2026-01", "Basic").safeParse({ ...valid, entry_period: "2025-12" }).success).toBe(false);
  });

  it("formats periods for display", () => {
    expect(formatPeriod("2026-01-05")).toBe("5 Januari 2026");
    expect(formatPeriod("2026-01")).toBe("Januari 2026");
  });
});

describe("dashboard grouping", () => {
  const row = (id: string, class_name: string, program_level: string | null): Entry => ({
    id,
    full_name: `Member ${id}`,
    receipt_number: `KW-${id}`,
    birth_place: "Bandung",
    birth_date: "2001-05-17",
    class_name,
    program_level,
    entry_period: "2026-01-05",
    listening: null,
    speaking: null,
    reading: null,
    writing: null,
    final_score: null,
    created_at: "",
    updated_at: "",
  });

  it("keeps the same class and level together and separates other levels", () => {
    const groups = groupEntries([
      row("1", "SERAWAI", "Basic"),
      row("2", "Mahakam", "Basic"),
      row("3", "serawai ", "Basic"),
      row("4", "Serawai", "Pre Basic"),
    ]);
    expect(groups.map((g) => [g.label, g.rows.map((r) => r.id)])).toEqual([
      ["Mahakam · Basic", ["2"]],
      ["Serawai · Pre Basic", ["4"]],
      ["SERAWAI · Basic", ["1", "3"]],
    ]);
  });
});
