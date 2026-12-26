import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { SiteShell } from "@/components/brand/site-shell";
import { InstitutionalHeader } from "@/components/institutional/page-header";
import { Button } from "@/components/ui/button";

const REFERENCE_PLANS = [
  {
    name: "FREE",
    price: "R$ 0/mês",
    positioning: "Entrada e experimentação",
    details: [
      "Planejado para validação inicial do ecossistema.",
      "Limites de eventos e usuários serão configuráveis em tabela de planos.",
    ],
  },
  {
    name: "PRO",
    price: "R$ 99/mês",
    positioning: "Organizadores em crescimento",
    details: [
      "Hipótese para organizadores com operação recorrente.",
      "Recursos e franquias ainda em definição antes da Fase 10.",
    ],
  },
  {
    name: "BUSINESS",
    price: "R$ 249/mês",
    positioning: "Produtoras e equipes",
    details: [
      "Hipótese para equipes multidisciplinares e múltiplos eventos.",
      "Recursos avançados dependem da validação das fases anteriores.",
    ],
  },
  {
    name: "ENTERPRISE",
    price: "Sob consulta",
    positioning: "Operações avançadas",
    details: [
      "Escopo personalizado para alto volume e governança dedicada.",
      "White-label e integrações dedicadas previstos somente quando validados.",
    ],
  },
];

const REVENUE_STREAMS = [
  "Taxa por ingresso vendido (Fase 5 — pendente de contrato e proposta P05).",
  "Comissão do marketplace mediante regras aceitas pelas partes (Fase 6).",
  "Assinatura de fornecedores e serviços profissionais (Fases 6 e 7).",
  "Venda de fotografias e conteúdos digitais (Fase 8).",
  "Destaques comerciais e publicidade identificada.",
];

export const Route = createFileRoute("/planos")({
  head: () => ({
    meta: [
      { title: "Planos (referência) — EVORA" },
      {
        name: "description",
        content:
          "Hipóteses iniciais de planos e monetização da EVORA para validação de mercado. Assinaturas ainda indisponíveis.",
      },
      { property: "og:title", content: "Planos (referência) — EVORA" },
      {
        property: "og:description",
        content: "Valores de referência ainda não disponíveis para contratação.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PlanosPage,
});

function PlanosPage() {
  return (
    <SiteShell>
      <section className="section-wrap">
        <InstitutionalHeader
          eyebrow="MODELO COMERCIAL · FASE 10"
          title="Planos previstos para validação."
          description="Os valores abaixo são hipóteses iniciais de referência para validação de mercado, não preços definitivos nem ofertas abertas."
          notice="Cobrança e assinaturas NÃO estão implementadas nem disponíveis para contratação. Regras finais serão configuradas em tabela com vigência na Fase 10."
        />

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {REFERENCE_PLANS.map((plan) => (
            <article
              key={plan.name}
              className="flex flex-col justify-between rounded-xl border border-border bg-card p-6"
            >
              <div>
                <span className="font-mono text-xs text-highlight">{plan.name}</span>
                <p className="mt-3 font-display text-2xl font-bold">{plan.price}</p>
                <p className="mt-1 text-xs text-muted-foreground">{plan.positioning}</p>
                <ul className="mt-5 list-disc space-y-2 pl-4 text-xs leading-6 text-muted-foreground">
                  {plan.details.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
              </div>
              <div className="mt-6 border-t border-border pt-4 text-[11px] text-muted-foreground">
                Indisponível para contratação
              </div>
            </article>
          ))}
        </div>

        <section className="mt-14 rounded-xl border border-border bg-card p-6">
          <h2 className="font-display text-xl font-semibold">
            Outras fontes de receita previstas na arquitetura
          </h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-7 text-muted-foreground">
            {REVENUE_STREAMS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="mt-5 text-xs text-muted-foreground">
            Separação contábil obrigatória: GMV (volume transacionado de ingressos) nunca é
            contabilizado como receita da EVORA.
          </p>
        </section>

        <div className="mt-10">
          <Button asChild variant="outline">
            <Link to="/contato">
              Acompanhar disponibilidade <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}
