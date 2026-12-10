import { describe, expect, it } from "vitest";

import { buildCsv, entrySchema, parseScore, resolveFinalScore, type Entry } from "@/lib/entries";

const valid = {
  full_name: "  Siti   Nurhaliza ",
  receipt_number: "KW-00123",
  birth_place: "Bandung",
  birth_date: "2001-05-17",
  class_name: "Kelas A",
  entry_period: "2026-01",
};

describe("member form rules", () => {
  it("keeps the member's capitalisation and tidies spaces in the name", () => {
    expect(entrySchema.parse(valid).full_name).toBe("Siti Nurhaliza");
  });

  it.each(["full_name", "receipt_number", "birth_place", "birth_date", "class_name", "entry_period"])(
    "requires %s",
    (field) => {
      expect(entrySchema.safeParse({ ...valid, [field]: "" }).success).toBe(false);
    },
  );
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
      `1,'=HYPERLINK(1),KW-1,"Kota Baru, Jambi",17 Mei 2001,"Kota Baru, Jambi, 17 Mei 2001",Kelas A,Januari 2026,80,,,,`,
    );
  });
});
