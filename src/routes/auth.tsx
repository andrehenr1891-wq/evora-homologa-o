import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { useSession } from "@/modules/identity/session-context";
import { SiteShell } from "@/components/brand/site-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { buyerSignupSchema, fullSignupSchema } from "@/modules/plans/schemas";

const LEGAL_DOC_VERSION = "minuta-v1";

function safeRedirectTarget(raw: string | undefined, fallback: string): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return fallback;
  return raw;
}

export const Route = createFileRoute("/auth")({
  validateSearch: z.object({
    mode: z.string().optional(),
    perfil: z.enum(["comprador", "organizador"]).optional(),
    redirectTo: z.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: "Entrar — EVORA" },
      { name: "description", content: "Acesso único à EVORA." },
      { property: "og:title", content: "Entrar — EVORA" },
      { property: "og:description", content: "Acesse seus ingressos ou organizações." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Auth,
});

function Auth() {
  const { signedIn, recovery } = useSession();
  const { mode, perfil, redirectTo } = Route.useSearch();
  const signup = mode === "cadastro";
  const forgot = mode === "recuperar";
  const navigate = useNavigate();
  const [accountType, setAccountType] = useState<"comprador" | "organizador">(
    perfil ?? "organizador",
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [acceptedCookies, setAcceptedCookies] = useState(false);
  const [acceptedCancellation, setAcceptedCancellation] = useState(false);

  const postAuthDestination = safeRedirectTarget(
    redirectTo,
    signup && accountType === "comprador" ? "/meus-ingressos" : "/organizacoes",
  );

  useEffect(() => {
    if (signedIn && !recovery) {
      void navigate({ to: postAuthDestination, replace: true });
    }
  }, [signedIn, recovery, navigate, postAuthDestination]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    try {
      if (forgot) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setMessage("Se a conta puder receber recuperação, enviaremos um link por e-mail.");
      } else if (signup) {
        const nowIso = new Date().toISOString();

        if (accountType === "comprador") {
          const parsed = buyerSignupSchema.safeParse({
            fullName: String(form.get("name") ?? "").trim(),
            email,
            phone: String(form.get("phone") ?? "").trim(),
            documentNumber: String(form.get("documentNumber") ?? "").trim(),
            password,
            confirmPassword: String(form.get("confirmPassword") ?? ""),
            acceptedTerms,
            acceptedPrivacy,
            acceptedCookies,
            acceptedCancellation,
          });
          if (!parsed.success) {
            setMessage(parsed.error.issues[0]?.message ?? "Verifique os dados informados.");
            return;
          }
          const { data, error } = await supabase.auth.signUp({
            email: parsed.data.email,
            password: parsed.data.password,
            options: {
              emailRedirectTo: `${window.location.origin}/auth`,
              data: {
                display_name: parsed.data.fullName,
                full_name: parsed.data.fullName,
                phone: parsed.data.phone,
                account_intent: "participant",
                ...(parsed.data.documentNumber
                  ? { document_number: parsed.data.documentNumber.replace(/\D/g, "") }
                  : {}),
                terms_version: LEGAL_DOC_VERSION,
                terms_accepted_at: nowIso,
                privacy_version: LEGAL_DOC_VERSION,
                privacy_accepted_at: nowIso,
                cookies_accepted_at: nowIso,
                cancellation_accepted_at: nowIso,
              },
            },
          });
          if (error) throw error;
          if (data.session) await navigate({ to: postAuthDestination });
          else setMessage("Confira seu e-mail para confirmar a conta antes de entrar.");
        } else {
          const parsed = fullSignupSchema.safeParse({
            fullName: String(form.get("name") ?? "").trim(),
            email,
            phone: String(form.get("phone") ?? "").trim(),
            companyName: String(form.get("companyName") ?? "").trim(),
            documentNumber: String(form.get("documentNumber") ?? "").trim(),
            password,
            confirmPassword: String(form.get("confirmPassword") ?? ""),
            acceptedTerms,
            acceptedPrivacy,
            acceptedCookies,
            acceptedCancellation,
          });

          if (!parsed.success) {
            setMessage(parsed.error.issues[0]?.message ?? "Verifique os dados informados.");
            return;
          }

          const { data, error } = await supabase.auth.signUp({
            email: parsed.data.email,
            password: parsed.data.password,
            options: {
              emailRedirectTo: `${window.location.origin}/auth`,
              data: {
                display_name: parsed.data.fullName,
                full_name: parsed.data.fullName,
                phone: parsed.data.phone,
                company_name: parsed.data.companyName,
                account_intent: "organizer",
                document_number: parsed.data.documentNumber.replace(/\D/g, ""),
                terms_version: LEGAL_DOC_VERSION,
                terms_accepted_at: nowIso,
                privacy_version: LEGAL_DOC_VERSION,
                privacy_accepted_at: nowIso,
                cookies_accepted_at: nowIso,
                cancellation_accepted_at: nowIso,
              },
            },
          });
          if (error) throw error;
          if (data.session) await navigate({ to: postAuthDestination });
          else setMessage("Confira seu e-mail para confirmar a conta antes de entrar.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await navigate({ to: postAuthDestination });
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : "";
      const lower = raw.toLowerCase();
      if (lower.includes("rate limit") || lower.includes("429")) {
        setMessage(
          "Limite temporário de envio de e-mails atingido. Aguarde alguns minutos e tente novamente.",
        );
      } else if (lower.includes("already registered") || lower.includes("already exists")) {
        setMessage("Este e-mail já está cadastrado. Tente entrar ou recuperar sua senha.");
      } else if (lower.includes("invalid login credentials")) {
        setMessage("E-mail ou senha incorretos.");
      } else if (lower.includes("email not confirmed")) {
        setMessage("Confirme seu e-mail pelo link enviado antes de entrar.");
      } else {
        setMessage(
          raw ||
            "Não foi possível concluir. Confira os dados e a confirmação do e-mail; tente novamente.",
        );
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <SiteShell>
      <section className="section-wrap">
        <div className="mx-auto max-w-lg rounded-2xl border border-border bg-card p-8">
          <div className="eyebrow">ACESSO ÚNICO · EVORA</div>
          <h1 className="mt-5 mb-3 font-display text-3xl font-semibold">
            {forgot ? "Recuperar acesso" : signup ? "Criar sua conta" : "Bem-vindo à EVORA"}
          </h1>
          <p className="mb-6 text-sm text-muted-foreground">
            {signup
              ? "Escolha como deseja usar a EVORA: compre ingressos como participante ou gerencie seus eventos como produtora."
              : "Uma conta para acessar seus ingressos e suas organizações."}
          </p>

          {signup && (
            <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl border border-border bg-background/60 p-1">
              <button
                type="button"
                onClick={() => setAccountType("comprador")}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  accountType === "comprador"
                    ? "bg-cyan-500 text-slate-950"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Quero comprar ingressos
              </button>
              <button
                type="button"
                onClick={() => setAccountType("organizador")}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  accountType === "organizador"
                    ? "bg-cyan-500 text-slate-950"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Quero organizar eventos
              </button>
            </div>
          )}

          <form onSubmit={submit} className="space-y-4">
            {signup && (
              <>
                <div>
                  <Label htmlFor="name">Nome completo *</Label>
                  <Input id="name" name="name" maxLength={120} autoComplete="name" required />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="phone">Telefone / WhatsApp *</Label>
                    <Input
                      id="phone"
                      name="phone"
                      placeholder="(31) 99999-9999"
                      autoComplete="tel"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="documentNumber">
                      {accountType === "comprador" ? "CPF (opcional)" : "CPF ou CNPJ *"}
                    </Label>
                    <Input
                      id="documentNumber"
                      name="documentNumber"
                      placeholder="Somente números ou formatado"
                      required={accountType === "organizador"}
                    />
                  </div>
                </div>
                {accountType === "organizador" && (
                  <div>
                    <Label htmlFor="companyName">Empresa ou produtora *</Label>
                    <Input id="companyName" name="companyName" maxLength={160} required />
                  </div>
                )}
              </>
            )}

            <div>
              <Label htmlFor="email">E-mail *</Label>
              <Input id="email" name="email" type="email" autoComplete="email" required />
            </div>

            {!forgot && (
              <>
                <div>
                  <Label htmlFor="password">Senha *</Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    minLength={8}
                    autoComplete={signup ? "new-password" : "current-password"}
                    required
                  />
                  {signup && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Use pelo menos 8 caracteres.
                    </p>
                  )}
                </div>
                {signup && (
                  <div>
                    <Label htmlFor="confirmPassword">Confirmar senha *</Label>
                    <Input
                      id="confirmPassword"
                      name="confirmPassword"
                      type="password"
                      minLength={8}
                      autoComplete="new-password"
                      required
                    />
                  </div>
                )}
              </>
            )}

            {signup && (
              <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
                <p className="font-medium text-foreground">
                  Concordância obrigatória com os documentos da EVORA:
                </p>
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    Li e concordo com os{" "}
                    <Link to="/termos" className="underline">
                      Termos de Uso
                    </Link>
                    .
                  </span>
                </label>
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    checked={acceptedPrivacy}
                    onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    Li e concordo com a{" "}
                    <Link to="/privacidade" className="underline">
                      Política de Privacidade
                    </Link>
                    .
                  </span>
                </label>
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    checked={acceptedCookies}
                    onChange={(e) => setAcceptedCookies(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    Li e concordo com a{" "}
                    <Link to="/cookies" className="underline">
                      Política de Cookies
                    </Link>
                    .
                  </span>
                </label>
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    checked={acceptedCancellation}
                    onChange={(e) => setAcceptedCancellation(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    Li e concordo com a{" "}
                    <Link to="/cancelamento" className="underline">
                      Política de Cancelamento e Reembolso
                    </Link>
                    .
                  </span>
                </label>
              </div>
            )}

            <Button className="w-full" disabled={busy}>
              {busy
                ? "Aguarde…"
                : forgot
                  ? "Enviar link de recuperação"
                  : signup
                    ? "Criar conta"
                    : "Entrar"}
            </Button>
          </form>

          {message && (
            <p role="status" className="mt-4 text-sm">
              {message}
            </p>
          )}

          <div className="mt-6 flex flex-wrap justify-between gap-3 text-sm text-muted-foreground">
            {signup ? (
              <Link to="/auth" search={{}}>
                Já tenho uma conta
              </Link>
            ) : (
              <Link to="/auth" search={{ mode: "cadastro" }}>
                Criar conta
              </Link>
            )}
            {forgot ? (
              <Link to="/auth" search={{}}>
                Voltar para entrar
              </Link>
            ) : (
              <Link to="/auth" search={{ mode: "recuperar" }}>
                Esqueci minha senha
              </Link>
            )}
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
