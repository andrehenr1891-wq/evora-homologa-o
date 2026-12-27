import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { SiteShell } from "@/components/brand/site-shell";
import { InstitutionalHeader } from "@/components/institutional/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { submitCrmLead } from "@/lib/crm.functions";
import { crmLeadSchema } from "@/modules/identity/rbac";

const PRIVACY_NOTICE_VERSION = "minuta-v1";

export const Route = createFileRoute("/contato")({
  head: () => ({
    meta: [
      { title: "Contato — EVORA" },
      {
        name: "description",
        content:
          "Solicite uma demonstração da plataforma EVORA. Leads são registrados com proteção LGPD e rate limit no ambiente de homologação.",
      },
      { property: "og:title", content: "Contato — EVORA" },
      {
        property: "og:description",
        content: "Solicitação de demonstração da EVORA.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ContatoPage,
});

function ContatoPage() {
  const sendLead = useServerFn(submitCrmLead);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null,
  );
  const [acknowledged, setAcknowledged] = useState(false);

  const mutation = useMutation({
    mutationFn: sendLead,
    onSuccess: (result) => {
      setFeedback({
        type: "success",
        text: `Solicitação registrada com sucesso (protocolo ${result.id.slice(0, 8)}).`,
      });
    },
    onError: (err) => {
      setFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Não foi possível registrar a solicitação. Tente novamente.",
      });
    },
  });

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    if (!acknowledged) {
      setFeedback({
        type: "error",
        text: "Confirme a ciência da Política de Privacidade antes de enviar.",
      });
      return;
    }

    const form = e.currentTarget;
    const fd = new FormData(form);
    const rawPhone = String(fd.get("phone") ?? "").trim();
    const rawCompany = String(fd.get("company") ?? "").trim();
    const rawEventType = String(fd.get("eventType") ?? "").trim();
    const rawParticipants = String(fd.get("estimatedParticipants") ?? "").trim();

    const candidate: Record<string, unknown> = {
      name: String(fd.get("name") ?? "").trim(),
      email: String(fd.get("email") ?? "").trim(),
      need: String(fd.get("need") ?? "").trim(),
      privacyNoticeVersion: PRIVACY_NOTICE_VERSION,
    };
    if (rawPhone) candidate["phone"] = rawPhone;
    if (rawCompany) candidate["company"] = rawCompany;
    if (rawEventType) candidate["eventType"] = rawEventType;
    if (rawParticipants) candidate["estimatedParticipants"] = Number(rawParticipants);

    const parsed = crmLeadSchema.safeParse(candidate);
    if (!parsed.success) {
      setFeedback({
        type: "error",
        text: parsed.error.issues[0]?.message ?? "Verifique os campos informados.",
      });
      return;
    }

    mutation.mutate(
      { data: parsed.data },
      {
        onSuccess: () => {
          form.reset();
          setAcknowledged(false);
        },
      },
    );
  }

  return (
    <SiteShell>
      <section className="section-wrap">
        <InstitutionalHeader
          eyebrow="CONTATO E DEMONSTRAÇÃO"
          title="Solicitar demonstração."
          description="Envie os detalhes do seu evento ou operação. Sua solicitação é registrada diretamente na tabela crm_leads do ambiente de homologação (EVORA Homologação) com validação de entrada e proteção contra abuso."
          notice="Ambiente de homologação: os registros enviados aqui são gravados no banco de homologação para validação da Fase 1. O disparo automático de e-mail transacional permanece desativado até a definição do domínio de envio."
        />

        <div className="grid gap-8 lg:grid-cols-2">
          <article className="rounded-xl border border-border bg-card p-6">
            <h2 className="font-display text-xl font-semibold">Formulário de contato</h2>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <Label htmlFor="lead-name">Nome completo *</Label>
                <Input id="lead-name" name="name" minLength={2} maxLength={120} required />
              </div>

              <div>
                <Label htmlFor="lead-email">E-mail corporativo ou pessoal *</Label>
                <Input id="lead-email" name="email" type="email" maxLength={254} required />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="lead-phone">Telefone / WhatsApp</Label>
                  <Input id="lead-phone" name="phone" maxLength={40} />
                </div>
                <div>
                  <Label htmlFor="lead-company">Empresa ou produtora</Label>
                  <Input id="lead-company" name="company" maxLength={120} />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="lead-event-type">Tipo de evento</Label>
                  <Input
                    id="lead-event-type"
                    name="eventType"
                    placeholder="Congresso, festival, feira…"
                    maxLength={80}
                  />
                </div>
                <div>
                  <Label htmlFor="lead-participants">Participantes estimados</Label>
                  <Input
                    id="lead-participants"
                    name="estimatedParticipants"
                    type="number"
                    min={1}
                    max={10000000}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="lead-need">Descrição da necessidade *</Label>
                <textarea
                  id="lead-need"
                  name="need"
                  minLength={10}
                  maxLength={2000}
                  rows={4}
                  required
                  className="mt-1 flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>

              <label className="flex items-start gap-2 text-sm text-muted-foreground">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(e) => setAcknowledged(e.target.checked)}
                  className="mt-1"
                />
                <span>
                  Li e estou ciente da{" "}
                  <Link to="/privacidade" className="underline">
                    Minuta da Política de Privacidade
                  </Link>{" "}
                  (versão {PRIVACY_NOTICE_VERSION}).
                </span>
              </label>

              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? "Enviando…" : "Enviar solicitação"}
              </Button>

              {feedback && (
                <p
                  role={feedback.type === "error" ? "alert" : "status"}
                  className={`text-sm ${
                    feedback.type === "error" ? "text-destructive" : "text-foreground"
                  }`}
                >
                  {feedback.text}
                </p>
              )}
            </form>
          </article>

          <article className="rounded-xl border border-border bg-card p-6">
            <h2 className="font-display text-xl font-semibold">Status das integrações</h2>
            <dl className="mt-4 space-y-4 text-sm">
              <div className="border-b border-border pb-3">
                <dt className="font-medium text-foreground">Banco de leads (`crm_leads`)</dt>
                <dd className="mt-1 text-muted-foreground">
                  Ativo no ambiente de homologação via RPC `submit_crm_lead` com política RLS
                  restrita ao atendimento comercial.
                </dd>
              </div>
              <div className="border-b border-border pb-3">
                <dt className="font-medium text-foreground">Proteção contra abuso</dt>
                <dd className="mt-1 text-muted-foreground">
                  Rate limiting ativo no servidor (5 envios a cada 10 minutos por IP) além de
                  validação estrita de schema.
                </dd>
              </div>
              <div>
                <dt className="font-medium text-foreground">E-mail transacional</dt>
                <dd className="mt-1 text-muted-foreground">
                  Pendente de configuração de domínio próprio; os leads são persistidos no banco
                  mesmo sem disparo de e-mail.
                </dd>
              </div>
            </dl>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild variant="outline" size="sm">
                <Link to="/ajuda">Ver central de ajuda</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/privacidade">Minuta de privacidade</Link>
              </Button>
            </div>
          </article>
        </div>
      </section>
    </SiteShell>
  );
}
