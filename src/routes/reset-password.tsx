import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { INSTITUTION_NAME } from "@/lib/entries";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: `Password Baru — ${INSTITUTION_NAME}` },
      { name: "description", content: "Buat password baru untuk akun admin." },
      { property: "og:title", content: `Password Baru — ${INSTITUTION_NAME}` },
      { property: "og:description", content: "Buat password baru untuk akun admin." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const fromRecoveryLink = window.location.hash.includes("type=recovery");
    void supabase.auth.getSession().then(({ data }) => {
      if (fromRecoveryLink || data.session) setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (password.length < 8 || password.length > 72) {
      toast.error("Password harus 8–72 karakter.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error("Password gagal diganti. Minta tautan baru lalu coba lagi.");
      return;
    }
    toast.success("Password berhasil diganti.");
    await navigate({ to: "/admin", replace: true });
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="h-1.5 bg-linear-to-r from-primary via-gold to-primary" />
      <main className="mx-auto w-full max-w-md px-4 pt-10 pb-12">
        <Brand subtitle="Dashboard Admin" framed />
        <section className="mt-8 rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h1 className="font-display text-2xl font-semibold">Buat Password Baru</h1>
          {ready ? (
            <form onSubmit={onSubmit} noValidate className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="new-password">Password baru</Label>
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11"
                />
              </div>
              <Button type="submit" className="h-11 w-full" disabled={busy}>
                {busy && <Loader2 className="animate-spin" aria-hidden />}
                Simpan password
              </Button>
            </form>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              Buka halaman ini dari tautan yang dikirim ke email Anda.
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
