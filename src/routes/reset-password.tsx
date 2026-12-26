import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useSession } from "@/modules/identity/session-context";
import { SiteShell } from "@/components/brand/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nova senha — EVORA" },
      { name: "description", content: "Recuperação de acesso EVORA." },
      { property: "og:title", content: "Nova senha — EVORA" },
      { property: "og:description", content: "Defina sua nova senha." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Reset,
});
function Reset() {
  const { recovery: sessionRecovery } = useSession();
  const [hashRecovery, setRecovery] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setRecovery(new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery");
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!(hashRecovery || sessionRecovery)) return;
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password"));
    if (password !== form.get("confirm")) {
      setMessage("As senhas precisam ser iguais.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      setMessage(
        error
          ? "Link inválido ou expirado. Solicite outra recuperação."
          : "Senha atualizada. Você pode entrar com a nova senha.",
      );
    } catch {
      setMessage("Não foi possível atualizar a senha. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <SiteShell>
      <section className="section-wrap">
        <div className="mx-auto max-w-md rounded-xl border border-border p-8">
          <h1 className="mb-6 text-3xl font-display">Definir nova senha</h1>
          {!(hashRecovery || sessionRecovery) ? (
            <p role="status">
              Abra o link de recuperação recebido por e-mail para definir uma nova senha.
            </p>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <Label htmlFor="password">Nova senha</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
              />
              <Label htmlFor="confirm">Confirme a nova senha</Label>
              <Input
                id="confirm"
                name="confirm"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
              />
              <Button disabled={busy}>Salvar nova senha</Button>
            </form>
          )}
          {message && (
            <p role="status" className="mt-4">
              {message}
            </p>
          )}
        </div>
      </section>
    </SiteShell>
  );
}
