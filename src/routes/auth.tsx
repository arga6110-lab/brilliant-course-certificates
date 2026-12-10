import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2, MailCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { INSTITUTION_NAME } from "@/lib/entries";

export const Route = createFileRoute("/auth")({
  // The sign-up form is not linked anywhere: it opens only from /auth?daftar=1, which the
  // owner sends to someone they gave admin access. The database still rejects other emails.
  validateSearch: (s: Record<string, unknown>): { daftar?: string } =>
    s["daftar"] === "1" || s["daftar"] === 1 ? { daftar: "1" } : {},
  head: () => ({
    meta: [
      { title: `Masuk Admin — ${INSTITUTION_NAME}` },
      { name: "description", content: "Halaman masuk untuk admin data sertifikat." },
      { property: "og:title", content: `Masuk Admin — ${INSTITUTION_NAME}` },
      { property: "og:description", content: "Halaman masuk untuk admin data sertifikat." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

const credentials = z.object({
  email: z.string().trim().email("Email tidak valid").max(255),
  password: z.string().min(8, "Password minimal 8 karakter").max(72),
});

type Mode = "signin" | "signup" | "forgot";

const copy: Record<Mode, { title: string; hint: string; button: string }> = {
  signin: {
    title: "Masuk Admin",
    hint: "Masuk untuk mengelola data sertifikat member.",
    button: "Masuk",
  },
  signup: {
    title: "Buat Akun Admin",
    hint: "Hanya email yang sudah diberi akses admin yang bisa membuat akun.",
    button: "Daftar",
  },
  forgot: {
    title: "Lupa Password",
    hint: "Kami akan mengirim tautan untuk membuat password baru ke email Anda.",
    button: "Kirim tautan",
  },
};

function AuthPage() {
  const navigate = useNavigate();
  const { daftar } = Route.useSearch();
  const [mode, setMode] = useState<Mode>(daftar ? "signup" : "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Arriving already signed in (for example from the confirmation email) goes straight in.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/admin", replace: true });
    });
  }, [navigate]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = credentials.safeParse({
      email,
      password: mode === "forgot" ? "placeholder-ok" : password,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Data tidak valid");
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword(parsed.data);
        if (error) {
          toast.error(
            error.message.toLowerCase().includes("confirm")
              ? "Email belum dikonfirmasi. Buka tautan konfirmasi di email Anda."
              : "Email atau password salah.",
          );
          return;
        }
        await navigate({ to: "/admin", replace: true });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          ...parsed.data,
          options: { emailRedirectTo: `${window.location.origin}/auth` },
        });
        if (error) {
          toast.error("Pendaftaran ditolak. Hanya email yang sudah diberi akses admin yang bisa mendaftar.");
          return;
        }
        if (data.session) await navigate({ to: "/admin", replace: true });
        else setNotice("Cek email Anda dan buka tautan konfirmasi, lalu masuk di halaman ini.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) {
          toast.error("Tautan gagal dikirim. Coba lagi beberapa saat.");
          return;
        }
        setNotice("Jika email terdaftar, tautan untuk membuat password baru sudah dikirim.");
      }
    } finally {
      setBusy(false);
    }
  }

  const text = copy[mode];

  return (
    <div className="min-h-screen bg-background">
      <div className="h-1.5 bg-linear-to-r from-primary via-gold to-primary" />
      <main className="mx-auto w-full max-w-md px-4 pt-10 pb-12">
        <Brand subtitle="Dashboard Admin" framed />
        <section className="mt-8 rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h1 className="font-display text-2xl font-semibold">{text.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{text.hint}</p>

          {notice && (
            <div className="mt-4 flex gap-2 rounded-lg border border-gold/50 bg-gold/15 p-3 text-sm text-gold-foreground">
              <MailCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
              <p>{notice}</p>
            </div>
          )}

          <form onSubmit={onSubmit} noValidate className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11"
              />
            </div>
            {mode !== "forgot" && (
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11"
                />
              </div>
            )}
            <Button type="submit" className="h-11 w-full" disabled={busy}>
              {busy && <Loader2 className="animate-spin" aria-hidden />}
              {text.button}
            </Button>
          </form>

          <div className="mt-5 flex flex-wrap justify-between gap-2 text-sm">
            {mode === "signin" ? (
              <button type="button" className="underline underline-offset-4" onClick={() => setMode("forgot")}>
                Lupa password?
              </button>
            ) : (
              <button type="button" className="underline underline-offset-4" onClick={() => setMode("signin")}>
                Kembali ke halaman masuk
              </button>
            )}
          </div>
        </section>
        <p className="mt-6 text-center text-sm">
          <Link to="/" className="text-muted-foreground underline underline-offset-4">
            Kembali ke form member
          </Link>
        </p>
      </main>
    </div>
  );
}
