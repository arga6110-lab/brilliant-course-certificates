import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";
import {
  Download,
  FileSpreadsheet,
  Loader2,
  LogOut,
  Pencil,
  Save,
  Search,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PeriodPicker } from "@/components/period-picker";
import { Brand } from "@/components/brand";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { downloadBlob } from "@/lib/download";
import {
  buildCsv,
  entryEditSchema,
  EXPORT_HEADERS,
  exportRows,
  formatPeriod,
  formatTTL,
  INSTITUTION_NAME,
  parseScore,
  resolveFinalScore,
  SCORE_FIELDS,
  SCORE_LABELS,
  classKey,
  groupEntries,
  PROGRAM_LEVELS,
  type Entry,
  type ScoreField,
  type Scores,
} from "@/lib/entries";
import { entriesQuery, isAdminQuery } from "@/lib/queries";

type AdminSearch = { q?: string; periode?: string; kelas?: string; level?: string; grup?: string };

const text = (value: unknown) => (typeof value === "string" && value !== "" ? value : undefined);

export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: (s: Record<string, unknown>): AdminSearch => {
    const q = text(s["q"]);
    const periode = text(s["periode"]);
    const kelas = text(s["kelas"]);
    const level = text(s["level"]);
    const grup = text(s["grup"]);
    return {
      ...(q && { q }),
      ...(periode && { periode }),
      ...(kelas && { kelas }),
      ...(level && { level }),
      ...(grup && { grup }),
    };
  },
  loader: async ({ context }) => {
    const isAdmin = await context.queryClient.ensureQueryData(isAdminQuery(context.user.id));
    if (isAdmin) {
      await context.queryClient.ensureQueryData(entriesQuery);
    }
    return { userId: context.user.id, email: context.user.email ?? "" };
  },
  head: () => ({
    meta: [
      { title: `Dashboard Admin — ${INSTITUTION_NAME}` },
      { name: "description", content: "Kelola data sertifikat dan nilai tutor per kelas." },
      { property: "og:title", content: `Dashboard Admin — ${INSTITUTION_NAME}` },
      { property: "og:description", content: "Kelola data sertifikat dan nilai tutor per kelas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  errorComponent: AdminError,
  notFoundComponent: () => <p className="p-8 text-center">Halaman tidak ditemukan.</p>,
  component: AdminPage,
});

function AdminError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 text-center">
      <div>
        <h1 className="font-display text-2xl font-semibold">Data tidak bisa dimuat</h1>
        <p className="mt-2 text-sm text-muted-foreground">Periksa koneksi internet lalu coba lagi.</p>
        <Button
          className="mt-5"
          onClick={() => {
            void router.invalidate();
            reset();
          }}
        >
          Coba lagi
        </Button>
      </div>
    </div>
  );
}

function AdminPage() {
  const { userId, email } = Route.useLoaderData();
  const { data: isAdmin } = useSuspenseQuery(isAdminQuery(userId));
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="h-1.5 bg-linear-to-r from-primary via-gold to-primary" />
      <header className="border-b border-border bg-card">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-4 sm:px-6">
          <Brand subtitle="Dashboard Admin" />
          <div className="flex items-center gap-3">
            <span className="hidden max-w-56 truncate text-sm text-muted-foreground md:block">
              {email}
            </span>
            <Button variant="outline" size="sm" onClick={signOut}>
              <LogOut aria-hidden /> Keluar
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
        {isAdmin ? <Dashboard /> : <NotAdmin email={email} />}
      </main>
    </div>
  );
}

function NotAdmin({ email }: { email: string }) {
  return (
    <div className="mx-auto mt-10 max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
      <ShieldAlert className="mx-auto size-10 text-destructive" aria-hidden />
      <h1 className="mt-3 font-display text-2xl font-semibold">Akun ini bukan admin</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        <span className="font-medium break-all text-foreground">{email}</span> tidak memiliki akses
        ke dashboard. Keluar lalu masuk dengan email admin.
      </p>
      <Link to="/" className="mt-4 inline-block text-sm underline underline-offset-4">
        Kembali ke form member
      </Link>
    </div>
  );
}

function Dashboard() {
  const { data: entries } = useSuspenseQuery(entriesQuery);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const q = search.q ?? "";
  const periode = search.periode ?? "all";
  const kelas = search.kelas ? classKey(search.kelas) : "all";
  const level = search.level ?? "all";

  const periods = useMemo(
    () => [...new Set(entries.map((e) => e.entry_period))].sort().reverse(),
    [entries],
  );

  // Every class + level pair is its own group, built from what members sent.
  const allGroups = useMemo(() => groupEntries(entries), [entries]);

  const classOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const g of allGroups) if (!seen.has(g.classKey)) seen.set(g.classKey, g.className);
    return [...seen.entries()].map(([key, label]) => ({ key, label }));
  }, [allGroups]);

  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return allGroups
      .filter((g) => (kelas === "all" || g.classKey === kelas) && (level === "all" || g.level === level))
      .map((g) => ({
        ...g,
        total: g.rows.length,
        rows: g.rows.filter(
          (e) =>
            (periode === "all" || e.entry_period === periode) &&
            (!needle ||
              e.full_name.toLowerCase().includes(needle) ||
              e.receipt_number.toLowerCase().includes(needle)),
        ),
      }));
  }, [allGroups, q, periode, kelas, level]);

  const activeGroup = groups.find((g) => g.key === search.grup)?.key ?? groups[0]?.key;

  const setSearch = (patch: AdminSearch) =>
    void navigate({
      to: ".",
      search: (prev) => {
        const next = { ...prev, ...patch };
        return {
          ...(next.q && { q: next.q }),
          ...(next.periode && { periode: next.periode }),
          ...(next.kelas && { kelas: next.kelas }),
          ...(next.level && { level: next.level }),
          ...(next.grup && { grup: next.grup }),
        };
      },
      replace: true,
    });

  if (entries.length === 0) {
    return <p className="py-10 text-center text-muted-foreground">Belum ada data member yang masuk.</p>;
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold">Data Sertifikat</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {entries.length} member terdaftar di {classOptions.length} kelas.
          </p>
        </div>
      </div>

      <div className="relative mt-5">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          aria-label="Cari nama atau nomor kwitansi"
          placeholder="Cari nama atau no. kwitansi…"
          value={q}
          onChange={(e) => setSearch({ q: e.target.value })}
          className="h-10 bg-card pl-9"
        />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Select
          value={kelas}
          onValueChange={(value) => setSearch({ kelas: value === "all" ? "" : value, grup: "" })}
        >
          <SelectTrigger aria-label="Filter nama kelas" className="h-10 w-full bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            <SelectItem value="all">Semua kelas</SelectItem>
            {classOptions.map(({ key, label }) => (
              <SelectItem key={key} value={key}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={level}
          onValueChange={(value) => setSearch({ level: value === "all" ? "" : value, grup: "" })}
        >
          <SelectTrigger aria-label="Filter level program" className="h-10 w-full bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua level</SelectItem>
            {PROGRAM_LEVELS.map((name) => (
              <SelectItem key={name} value={name}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={periode}
          onValueChange={(value) => setSearch({ periode: value === "all" ? "" : value })}
        >
          <SelectTrigger aria-label="Filter periode masuk" className="h-10 w-full bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            <SelectItem value="all">Semua periode</SelectItem>
            {periods.map((p) => (
              <SelectItem key={p} value={p}>
                {formatPeriod(p)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!activeGroup ? (
        <p className="py-10 text-center text-muted-foreground">
          Tidak ada kelas dengan pilihan kelas dan level tersebut.
        </p>
      ) : (
        <Tabs value={activeGroup} onValueChange={(grup) => setSearch({ grup })} className="mt-5">
          <TabsList className="h-auto flex-wrap justify-start gap-1 bg-secondary p-1">
            {groups.map((g) => (
              <TabsTrigger key={g.key} value={g.key} className="gap-2 px-4 py-2">
                {g.label}
                <Badge className="bg-gold text-gold-foreground hover:bg-gold">{g.total}</Badge>
              </TabsTrigger>
            ))}
          </TabsList>
          {groups.map((g) => (
            <TabsContent key={g.key} value={g.key} className="mt-4">
              <ClassTable name={g.label} total={g.total} rows={g.rows} />
            </TabsContent>
          ))}
        </Tabs>
      )}
    </>
  );
}

function fileBase(name: string) {
  return `sertifikat-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

function ClassTable({ name, total, rows }: { name: string; total: number; rows: Entry[] }) {
  const [exporting, setExporting] = useState(false);

  function exportCsv() {
    downloadBlob(new Blob([buildCsv(rows)], { type: "text/csv;charset=utf-8" }), `${fileBase(name)}.csv`);
  }

  async function exportExcel() {
    setExporting(true);
    try {
      const { default: writeExcelFile } = await import("write-excel-file/browser");
      const header = EXPORT_HEADERS.map((value) => ({ value, fontWeight: "bold" as const }));
      const body = exportRows(rows).map((row) => row.map((value) => ({ value })));
      const blob = await writeExcelFile([header, ...body]).toBlob();
      downloadBlob(blob, `${fileBase(name)}.xlsx`);
    } catch (error) {
      console.error(error);
      toast.error("File Excel gagal dibuat. Coba tombol CSV.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{name}</span> — menampilkan {rows.length}{" "}
          dari {total} member
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={exportExcel} disabled={rows.length === 0 || exporting}>
            {exporting ? <Loader2 className="animate-spin" aria-hidden /> : <FileSpreadsheet aria-hidden />}
            Export Excel
          </Button>
          <Button size="sm" variant="outline" onClick={exportCsv} disabled={rows.length === 0}>
            <Download aria-hidden /> Export CSV
          </Button>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="px-4 py-12 text-center text-sm text-muted-foreground">
          {total === 0
            ? "Belum ada member yang mengisi data untuk kelas ini."
            : "Tidak ada data yang cocok dengan pencarian atau filter."}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <Table className="min-w-[82rem]">
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">No</TableHead>
                <TableHead>Nama Lengkap</TableHead>
                <TableHead>No. Kwitansi</TableHead>
                <TableHead>TTL</TableHead>
                <TableHead>Level</TableHead>
                <TableHead>Periode Masuk</TableHead>
                {SCORE_FIELDS.map((field) => (
                  <TableHead key={field} className="w-24 text-center">
                    {SCORE_LABELS[field]}
                  </TableHead>
                ))}
                <TableHead className="w-48 text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((entry, index) => (
                <EntryRow key={`${entry.id}-${entry.updated_at}`} entry={entry} no={index + 1} />
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <p className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
        Nilai 0–100. Jika Nilai Akhir dikosongkan dan keempat nilai terisi, Nilai Akhir otomatis diisi
        rata-ratanya saat disimpan. Export mengikuti pencarian dan filter yang sedang aktif.
      </p>
    </section>
  );
}

const toText = (value: number | null) => (value === null ? "" : String(value));

function EntryRow({ entry, no }: { entry: Entry; no: number }) {
  const queryClient = useQueryClient();
  const initial = useMemo(
    () =>
      Object.fromEntries(SCORE_FIELDS.map((f) => [f, toText(entry[f])])) as Record<ScoreField, string>,
    [entry],
  );
  const [draft, setDraft] = useState(initial);
  const dirty = SCORE_FIELDS.some((f) => draft[f].trim() !== initial[f]);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("certificate_entries").delete().eq("id", entry.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      setConfirmDelete(false);
      await queryClient.invalidateQueries({ queryKey: entriesQuery.queryKey });
      toast.success(`Data ${entry.full_name} dihapus.`);
    },
    onError: () => toast.error("Data gagal dihapus. Coba lagi."),
  });

  const save = useMutation({
    mutationFn: async (scores: Scores) => {
      const { error } = await supabase.from("certificate_entries").update(scores).eq("id", entry.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: entriesQuery.queryKey });
      toast.success(`Nilai ${entry.full_name} tersimpan.`);
    },
    onError: () => toast.error("Nilai gagal disimpan. Coba lagi."),
  });

  function onSave() {
    const scores = {} as Scores;
    for (const field of SCORE_FIELDS) {
      const value = parseScore(draft[field]);
      if (value === "invalid") {
        toast.error(`${SCORE_LABELS[field]} harus berupa angka 0–100.`);
        return;
      }
      scores[field] = value;
    }
    scores.final_score = resolveFinalScore(scores);
    save.mutate(scores);
  }

  return (
    <TableRow>
      <TableCell className="text-muted-foreground">{no}</TableCell>
      <TableCell className="font-semibold">{entry.full_name}</TableCell>
      <TableCell>{entry.receipt_number}</TableCell>
      <TableCell>{formatTTL(entry.birth_place, entry.birth_date)}</TableCell>
      <TableCell>{entry.program_level ?? "—"}</TableCell>
      <TableCell>{formatPeriod(entry.entry_period)}</TableCell>
      {SCORE_FIELDS.map((field) => (
        <TableCell key={field} className="px-1.5">
          <Input
            inputMode="decimal"
            aria-label={`${SCORE_LABELS[field]} ${entry.full_name}`}
            value={draft[field]}
            onChange={(e) => setDraft((d) => ({ ...d, [field]: e.target.value }))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && dirty) onSave();
            }}
            placeholder="–"
            className="h-9 text-center"
          />
        </TableCell>
      ))}
      <TableCell>
        <div className="flex items-center justify-end gap-1.5">
          <Button
            size="sm"
            variant={dirty ? "default" : "outline"}
            disabled={!dirty || save.isPending}
            onClick={onSave}
            aria-label={`Simpan nilai ${entry.full_name}`}
          >
            {save.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
            Simpan
          </Button>
          <Button
            size="icon"
            variant="outline"
            className="size-8"
            onClick={() => setEditing(true)}
            aria-label={`Edit data ${entry.full_name}`}
            title="Edit data"
          >
            <Pencil aria-hidden />
          </Button>
          <Button
            size="icon"
            variant="outline"
            className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setConfirmDelete(true)}
            aria-label={`Hapus data ${entry.full_name}`}
            title="Hapus data"
          >
            <Trash2 aria-hidden />
          </Button>
        </div>

        {editing && <EditDialog entry={entry} onClose={() => setEditing(false)} />}

        <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Hapus data ini?</AlertDialogTitle>
              <AlertDialogDescription>
                Data <strong className="text-foreground">{entry.full_name}</strong> (No. Kwitansi{" "}
                {entry.receipt_number}) beserta nilainya akan dihapus permanen dan tidak bisa
                dikembalikan.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={remove.isPending}>Batal</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                disabled={remove.isPending}
                onClick={(e) => {
                  e.preventDefault();
                  remove.mutate();
                }}
              >
                {remove.isPending && <Loader2 className="animate-spin" aria-hidden />}
                Ya, hapus
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </TableCell>
    </TableRow>
  );
}

function EditDialog({ entry, onClose }: { entry: Entry; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    full_name: entry.full_name,
    receipt_number: entry.receipt_number,
    birth_place: entry.birth_place,
    birth_date: entry.birth_date,
    class_name: entry.class_name,
    program_level: entry.program_level ?? "",
    entry_period: entry.entry_period,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({});
  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  const update = useMutation({
    mutationFn: async (input: Omit<typeof form, "program_level"> & { program_level: string | null }) => {
      const { error } = await supabase.from("certificate_entries").update(input).eq("id", entry.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: entriesQuery.queryKey });
      toast.success("Perubahan data tersimpan.");
      onClose();
    },
    onError: () => toast.error("Perubahan gagal disimpan. Coba lagi."),
  });

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = entryEditSchema(entry.entry_period, entry.program_level).safeParse(form);
    if (!parsed.success) {
      const next: typeof errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof typeof form;
        next[key] ??= issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    update.mutate({ ...parsed.data, program_level: parsed.data.program_level || null });
  }

  const textField = (key: "full_name" | "receipt_number" | "birth_place" | "class_name", label: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={`edit-${key}`}>{label}</Label>
      <Input id={`edit-${key}`} value={form[key]} onChange={(e) => set(key)(e.target.value)} />
      {errors[key] && <p className="text-sm text-destructive">{errors[key]}</p>}
    </div>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Edit Data Member</DialogTitle>
          <DialogDescription>
            Perbaiki data sesuai yang akan dicetak di sertifikat. Nilai diubah langsung di tabel.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {textField("full_name", "Nama Lengkap")}
          {textField("receipt_number", "Nomor Kwitansi")}
          <div className="grid gap-4 sm:grid-cols-2">
            {textField("birth_place", "Tempat Lahir")}
            <div className="space-y-1.5">
              <Label htmlFor="edit-birth_date">Tanggal Lahir</Label>
              <Input
                id="edit-birth_date"
                type="date"
                value={form.birth_date}
                onChange={(e) => set("birth_date")(e.target.value)}
              />
              {errors.birth_date && <p className="text-sm text-destructive">{errors.birth_date}</p>}
            </div>
          </div>
          {textField("class_name", "Nama Kelas")}
          <div className="space-y-1.5">
            <Label htmlFor="edit-program_level">Level Program</Label>
            <Select value={form.program_level} onValueChange={set("program_level")}>
              <SelectTrigger id="edit-program_level" className="w-full">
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
            {errors.program_level && <p className="text-sm text-destructive">{errors.program_level}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-entry_period">Periode Masuk</Label>
            <PeriodPicker
              id="edit-entry_period"
              value={form.entry_period}
              onChange={set("entry_period")}
              invalid={!!errors.entry_period}
            />
            {errors.entry_period && <p className="text-sm text-destructive">{errors.entry_period}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={update.isPending}>
              Batal
            </Button>
            <Button type="submit" disabled={update.isPending}>
              {update.isPending && <Loader2 className="animate-spin" aria-hidden />}
              Simpan perubahan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
