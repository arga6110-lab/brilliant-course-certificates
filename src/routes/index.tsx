import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import { CalendarIcon, CheckCircle2, Loader2, PenLine } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { id as localeId } from "react-day-picker/locale";
import { toast } from "sonner";

import { PeriodPicker } from "@/components/period-picker";
import { Reveal } from "@/components/reveal";
import { ShrinkingBrand } from "@/components/brand";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import {
  entrySchema,
  formatBirthDate,
  formatPeriod,
  formatTTL,
  INSTITUTION_NAME,
  PROGRAM_LEVELS,
  type EntryInput,
} from "@/lib/entries";
import { cn } from "@/lib/utils";

const title = `Form Data Sertifikat — ${INSTITUTION_NAME}`;
const description =
  "Isi data diri Anda dengan benar untuk pencetakan sertifikat kursus bahasa Inggris.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

type FieldErrors = Partial<Record<keyof EntryInput, string>>;

const emptyForm = {
  full_name: "",
  receipt_number: "",
  birth_place: "",
  class_name: "",
  program_level: "",
  entry_period: "",
};

function Index() {
  const [form, setForm] = useState(emptyForm);
  const [birthDate, setBirthDate] = useState<Date | undefined>();
  const [dateOpen, setDateOpen] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitted, setSubmitted] = useState<EntryInput | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  // Validated data waiting for the member to check it, tick the box and send.
  const [review, setReview] = useState<EntryInput | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);

  const submit = useMutation({
    mutationFn: async (input: EntryInput) => {
      const { error } = await supabase.from("certificate_entries").insert(input);
      if (error) throw new Error(error.message);
      return input;
    },
    onSuccess: (input) => {
      setReview(null);
      setSubmitted(input);
      setDialogOpen(true);
      setForm(emptyForm);
      setBirthDate(undefined);
    },
    onError: () => {
      toast.error("Data gagal terkirim. Periksa koneksi internet Anda lalu coba lagi.");
    },
  });

  const set = (key: keyof typeof emptyForm) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => {
      const { [key]: _removed, ...rest } = e;
      return rest;
    });
  };

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = entrySchema.safeParse({
      ...form,
      birth_date: birthDate ? format(birthDate, "yyyy-MM-dd") : "",
    });
    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof EntryInput;
        next[key] ??= issue.message;
      }
      setErrors(next);
      toast.error("Masih ada data yang belum lengkap.");
      return;
    }
    setErrors({});
    setConfirmed(false);
    setReview(parsed.data);
  }

  const previewName = form.full_name.trim().replace(/\s+/g, " ");

  return (
    <div className="min-h-screen bg-background">
      <div className="h-1.5 bg-linear-to-r from-primary via-gold to-primary" />
      <main className="mx-auto w-full max-w-xl px-4 pt-8 pb-12 sm:px-6">
        <ShrinkingBrand subtitle="Data Sertifikat" />

        {submitted ? (
          <Reveal className="mt-8">
            <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-success" aria-hidden />
                <div>
                  <h1 className="font-display text-2xl font-semibold">Data Anda sudah terkirim</h1>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Periksa kembali ringkasan di bawah. Jika ada yang salah, segera hubungi admin{" "}
                    {INSTITUTION_NAME} sebelum sertifikat dicetak.
                  </p>
                </div>
              </div>
              <Summary entry={submitted} className="mt-6" />
              <Button
                variant="outline"
                className="mt-6 h-11 w-full"
                onClick={() => setSubmitted(null)}
              >
                <PenLine aria-hidden /> Isi data member lain
              </Button>
            </section>
          </Reveal>
        ) : (
          <>
            <Reveal className="mt-8" delay={120}>
              <h1 className="font-display text-3xl leading-tight font-semibold text-balance">
                Form Data Sertifikat
              </h1>
            </Reveal>
            <Reveal className="mt-4" delay={220}>
              <div className="rounded-xl border border-gold/50 bg-gold/15 p-4 text-sm leading-relaxed text-gold-foreground">
                <p className="font-semibold">Penting — baca sebelum mengisi</p>
                <p className="mt-1">
                  Tulis <strong>nama lengkap</strong> persis seperti yang ingin dicetak di
                  sertifikat. Perhatikan <strong>huruf besar/kecil</strong> dan{" "}
                  <strong>ejaan</strong>, karena nama akan dicetak sama persis dengan yang Anda
                  ketik.
                </p>
              </div>
            </Reveal>

            <Reveal className="mt-6" delay={320}>
              <form
                onSubmit={onSubmit}
                noValidate
                data-hydrated={hydrated}
                className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7"
              >
                <Field id="full_name" label="Nama Lengkap" error={errors.full_name}>
                  <Input
                    id="full_name"
                    value={form.full_name}
                    onChange={(e) => set("full_name")(e.target.value)}
                    placeholder="Contoh: Arga Maulana Syafar"
                    autoComplete="name"
                    autoCapitalize="words"
                    maxLength={120}
                    className="h-11 text-base"
                    aria-invalid={!!errors.full_name}
                  />
                  {previewName && (
                    <div className="mt-2 rounded-lg border border-dashed border-gold/70 bg-background px-3 py-2.5 text-center">
                      <p className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
                        Tampilan nama di sertifikat
                      </p>
                      <p className="mt-0.5 font-display text-xl font-semibold break-words">
                        {previewName}
                      </p>
                    </div>
                  )}
                </Field>

                <Field id="receipt_number" label="Nomor Kwitansi" error={errors.receipt_number}>
                  <Input
                    id="receipt_number"
                    value={form.receipt_number}
                    onChange={(e) => set("receipt_number")(e.target.value)}
                    placeholder="Lihat pada kwitansi pembayaran"
                    maxLength={50}
                    className="h-11 text-base"
                    aria-invalid={!!errors.receipt_number}
                  />
                </Field>

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field id="birth_place" label="Tempat Lahir" error={errors.birth_place}>
                    <Input
                      id="birth_place"
                      value={form.birth_place}
                      onChange={(e) => set("birth_place")(e.target.value)}
                      placeholder="Contoh: Bandung"
                      autoCapitalize="words"
                      maxLength={80}
                      className="h-11 text-base"
                      aria-invalid={!!errors.birth_place}
                    />
                  </Field>
                  <Field id="birth_date" label="Tanggal Lahir" error={errors.birth_date}>
                    <Popover open={dateOpen} onOpenChange={setDateOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          id="birth_date"
                          type="button"
                          variant="outline"
                          className={cn(
                            "h-11 w-full justify-start text-left text-base font-normal",
                            !birthDate && "text-muted-foreground",
                          )}
                          aria-invalid={!!errors.birth_date}
                        >
                          <CalendarIcon aria-hidden />
                          {birthDate
                            ? formatBirthDate(format(birthDate, "yyyy-MM-dd"))
                            : "Pilih tanggal"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          locale={localeId}
                          captionLayout="dropdown"
                          startMonth={new Date(1940, 0)}
                          endMonth={new Date()}
                          defaultMonth={birthDate ?? new Date(2005, 0)}
                          disabled={{ after: new Date() }}
                          selected={birthDate}
                          onSelect={(date) => {
                            setBirthDate(date);
                            setErrors(({ birth_date: _removed, ...rest }) => rest);
                            if (date) setDateOpen(false);
                          }}
                          className="pointer-events-auto p-3"
                        />
                      </PopoverContent>
                    </Popover>
                  </Field>
                </div>

                <div className="grid gap-5">
                  <Field id="class_name" label="Nama Kelas" error={errors.class_name}>
                    <Input
                      id="class_name"
                      value={form.class_name}
                      onChange={(e) => set("class_name")(e.target.value)}
                      placeholder="Contoh: SERAWAI"
                      maxLength={60}
                      className="h-11 text-base"
                      aria-invalid={!!errors.class_name}
                    />
                  </Field>
                  <Field id="program_level" label="Level Program" error={errors.program_level}>
                    <Select value={form.program_level} onValueChange={set("program_level")}>
                      <SelectTrigger
                        id="program_level"
                        className="h-11 w-full text-base"
                        aria-invalid={!!errors.program_level}
                      >
                        <SelectValue placeholder="Pilih level program" />
                      </SelectTrigger>
                      <SelectContent>
                        {PROGRAM_LEVELS.map((level) => (
                          <SelectItem key={level} value={level}>
                            {level}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <div>
                    <Field id="entry_period" label="Periode Masuk" error={errors.entry_period}>
                      <PeriodPicker
                        id="entry_period"
                        value={form.entry_period}
                        onChange={set("entry_period")}
                        invalid={!!errors.entry_period}
                      />
                    </Field>
                  </div>
                </div>

                <Button type="submit" className="h-12 w-full text-base">
                  Kirim Data
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  Semua kolom wajib diisi.
                </p>
              </form>
            </Reveal>
          </>
        )}

        <footer className="mt-10 text-center text-xs text-muted-foreground">
          © {INSTITUTION_NAME}
        </footer>
      </main>

      <Dialog
        open={review !== null}
        onOpenChange={(open) => {
          if (!open && !submit.isPending) setReview(null);
        }}
      >
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Periksa data Anda</DialogTitle>
            <DialogDescription>
              Data belum terkirim. Pastikan semuanya benar — data ini yang dicetak di sertifikat.
            </DialogDescription>
          </DialogHeader>
          {review && <Summary entry={review} />}
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gold/50 bg-gold/15 p-3 text-sm text-gold-foreground">
            <Checkbox
              className="mt-0.5 size-5 bg-background"
              checked={confirmed}
              onCheckedChange={(value) => setConfirmed(value === true)}
              disabled={submit.isPending}
            />
            <span className="font-medium">
              Saya sudah memeriksa, semua data di atas sudah benar.
            </span>
          </label>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-11"
              onClick={() => setReview(null)}
              disabled={submit.isPending}
            >
              <PenLine aria-hidden /> Edit lagi
            </Button>
            <Button
              type="button"
              className="h-11"
              disabled={!confirmed || submit.isPending}
              onClick={() => review && submit.mutate(review)}
            >
              {submit.isPending && <Loader2 className="animate-spin" aria-hidden />}
              {submit.isPending ? "Mengirim…" : "Ya, Kirim Data"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 font-display text-xl">
              <CheckCircle2 className="size-6 text-success" aria-hidden /> Data berhasil terkirim
            </AlertDialogTitle>
            <AlertDialogDescription>
              Terima kasih. Data berikut sudah kami terima dan akan dipakai untuk mencetak
              sertifikat Anda.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {submitted && <Summary entry={submitted} />}
          <AlertDialogFooter>
            <AlertDialogAction className="h-11">Selesai</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <Reveal className="min-w-0 space-y-1.5">
      <Label htmlFor={id} className="text-sm font-semibold">
        {label} <span className="text-destructive">*</span>
      </Label>
      {children}
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </Reveal>
  );
}

function Summary({ entry, className }: { entry: EntryInput; className?: string }) {
  const rows: [string, string][] = [
    ["Nama Lengkap", entry.full_name],
    ["Nomor Kwitansi", entry.receipt_number],
    ["Tempat, Tanggal Lahir", formatTTL(entry.birth_place, entry.birth_date)],
    ["Nama Kelas", entry.class_name],
    ["Level Program", entry.program_level],
    ["Periode Masuk", formatPeriod(entry.entry_period)],
  ];
  return (
    <dl
      className={cn(
        "divide-y divide-border rounded-xl border border-border bg-background",
        className,
      )}
    >
      {rows.map(([label, value]) => (
        <div key={label} className="px-4 py-2.5 text-left">
          <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
          <dd className="font-semibold break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
