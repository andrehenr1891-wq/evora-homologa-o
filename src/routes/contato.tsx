import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/brand/site-shell";
import { InstitutionalHeader } from "@/components/institutional/page-header";
import { Button } from "@/components/ui/button";

const PLANNED_FIELDS = [
  "Nome completo",
  "E-mail corporativo ou pessoal",
  "Telefone / WhatsApp",
  "Empresa ou produtora",
  "Tipo de evento",
  "Quantidade estimada de participantes",
  "Descrição da necessidade",
  "Registro de ciência da Política de Privacidade (consentimento quando aplicável)",
];

export const Route = createFileRoute("/contato")({
  head: () => ({
    meta: [
      { title: "Contato — EVORA" },
      {
        name: "description",
        content:
          "Informações sobre o canal comercial e o formulário de demonstração da EVORA, aguardando configuração de banco e e-mail.",
      },
      { property: "og:title", content: "Contato — EVORA" },
      {
        property: "og:description",
        content: "Solicitação de demonstração em fase de configuração técnica.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ContatoPage,
});

function ContatoPage() {
  return (
    <SiteShell>
      <section className="section-wrap">
        <InstitutionalHeader
          eyebrow="CONTATO E DEMONSTRAÇÃO"
          title="Solicitar demonstração."
          description="O formulário comercial da EVORA foi desenhado para gravar oportunidades diretamente no CRM interno (tabela crm_leads) e acionar notificações quando o serviço de e-mail estiver configurado."
          notice="Aguardando configuração: o envio e a persistência de leads dependem da migration crm_leads, do painel Master Admin e da comprovação de isolamento do ambiente de homologação. Nenhum botão ou formulário simulado é exibido."
        />

        <div className="grid gap-8 lg:grid-cols-2">
          <article className="rounded-xl border border-border bg-card p-6">
            <h2 className="font-display text-xl font-semibold">
              Campos previstos no formulário real
            </h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-7 text-muted-foreground">
              {PLANNED_FIELDS.map((field) => (
                <li key={field}>{field}</li>
              ))}
            </ul>
          </article>

          <article className="rounded-xl border border-border bg-card p-6">
            <h2 className="font-display text-xl font-semibold">Status das integrações</h2>
            <dl className="mt-4 space-y-4 text-sm">
              <div className="border-b border-border pb-3">
                <dt className="font-medium text-foreground">Banco de leads (`crm_leads`)</dt>
                <dd className="mt-1 text-muted-foreground">
                  Não implementado — migration da Fase 1 pendente no Lovable.
                </dd>
              </div>
              <div className="border-b border-border pb-3">
                <dt className="font-medium text-foreground">E-mail transacional</dt>
                <dd className="mt-1 text-muted-foreground">
                  Pendente de configuração — aguarda definição de domínio próprio.
                </dd>
              </div>
              <div>
                <dt className="font-medium text-foreground">Proteção contra abuso</dt>
                <dd className="mt-1 text-muted-foreground">
                  Rate limiting para formulários públicos previsto antes da abertura ao público.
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
