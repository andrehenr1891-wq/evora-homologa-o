import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { useSession } from "@/modules/identity/session-context";
import { SiteShell } from "@/components/brand/site-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
export const Route = createFileRoute("/auth")({
  validateSearch: z.object({ mode: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Entrar — EVORA" },
      { name: "description", content: "Acesso único à EVORA." },
      { property: "og:title", content: "Entrar — EVORA" },
      { property: "og:description", content: "Acesse suas organizações." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Auth,
});
function Auth() {
  const { signedIn, recovery } = useSession();
  const { mode } = Route.useSearch();
  const signup = mode === "cadastro";
  const forgot = mode === "recuperar";
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (signedIn && !recovery) void navigate({ to: "/organizacoes", replace: true });
  }, [signedIn, recovery, navigate]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password") ?? "");
    try {
      if (forgot) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setMessage("Se a conta puder receber recuperação, enviaremos um link por e-mail.");
      } else if (signup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth`,
            data: { display_name: String(form.get("name") ?? "") },
          },
        });
        if (error) throw error;
        if (data.session) await navigate({ to: "/organizacoes" });
        else setMessage("Confira seu e-mail para confirmar a conta antes de entrar.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await navigate({ to: "/organizacoes" });
      }
    } catch {
      setMessage(
        "Não foi possível concluir. Confira os dados e a confirmação do e-mail; tente novamente.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function google() {
    setBusy(true);
    setMessage("");
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: `${window.location.origin}/auth`,
      });
      if (result.error) throw result.error;
      if (!result.redirected) await navigate({ to: "/organizacoes" });
    } catch {
      setMessage("Não foi possível entrar com Google. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <SiteShell>
      <section className="section-wrap">
        <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-8">
          <div className="eyebrow">ACESSO ÚNICO · FASE 1</div>
          <h1 className="mt-5 mb-3 font-display text-3xl font-semibold">
            {forgot ? "Recuperar acesso" : signup ? "Criar sua conta" : "Bem-vindo à EVORA"}
          </h1>
          <p className="mb-6 text-sm text-muted-foreground">
            Uma conta para suas organizações. Não é necessário escolher um perfil para entrar.
          </p>
          <aside className="mb-6 text-xs text-muted-foreground">
            Fluxos implementados, ainda sem validação de persistência. Aguarde a definição de
            ambientes antes de usar dados reais.
          </aside>
          <form onSubmit={submit} className="space-y-4">
            {signup && (
              <div>
                <Label htmlFor="name">Nome de exibição</Label>
                <Input id="name" name="name" maxLength={120} autoComplete="name" required />
              </div>
            )}
            <div>
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" name="email" type="email" autoComplete="email" required />
            </div>
            {!forgot && (
              <div>
                <Label htmlFor="password">Senha</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  minLength={8}
                  autoComplete={signup ? "new-password" : "current-password"}
                  required
                />
                {signup && (
                  <p className="mt-1 text-xs text-muted-foreground">Use pelo menos 8 caracteres.</p>
                )}
              </div>
            )}
            <Button className="w-full" disabled={busy}>
              {busy
                ? "Aguarde…"
                : forgot
                  ? "Enviar link de recuperação"
                  : signup
                    ? "Criar conta"
                    : "Entrar com e-mail"}
            </Button>
          </form>
          {!forgot && (
            <Button
              disabled={busy}
              onClick={google}
              className="mt-4 w-full gap-2.5 border px-3 text-sm font-medium"
              style={{ background: "#131314", borderColor: "#8E918F", color: "#E3E3E3" }}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" style={{ width: 18, height: 18 }}>
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              Continuar com Google
            </Button>
          )}
          {message && (
            <p role="status" className="mt-4 text-sm">
              {message}
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-4 text-sm text-highlight">
            <Link to="/auth" search={{ mode: signup || forgot ? undefined : "cadastro" }}>
              {" "}
              {signup || forgot ? "Voltar para entrar" : "Criar conta"}
            </Link>
            {!forgot && (
              <Link to="/auth" search={{ mode: "recuperar" }}>
                Esqueci minha senha
              </Link>
            )}
            <Link to="/organizacoes">Minhas organizações</Link>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
