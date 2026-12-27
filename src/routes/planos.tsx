import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { SiteShell } from "@/components/brand/site-shell";
import { InstitutionalHeader } from "@/components/institutional/page-header";
import { Button } from "@/components/ui/button";
import { listPublicPlans } from "@/lib/plans.functions";
import { formatBrlFromCents } from "@/modules/finance/schemas";

const publicPlansOptions = () =>
  queryOptions({
    queryKey: ["public-plans"],
    queryFn: () => listPublicPlans(),
    retry: false,
  });

const REVENUE_STREAMS = [
  "Taxa por ingresso vendido (EVORA Tickets).",
  "Comissão do marketplace mediante regras aceitas pelas partes (EVORA Market).",
  "Assinatura de planos organizacionais e serviços profissionais.",
  "Gestão de fornecedores, patrocinadores, financeiro e credenciamento.",
];

export const Route = createFileRoute("/planos")({
  loader: ({ context }) => context.queryClient.ensureQueryData(publicPlansOptions()),
  head: () => ({
    meta: [
      { title: "Planos — EVORA" },
      {
        name: "description",
        content: "Planos e estrutura comercial da plataforma EVORA carregados dinamicamente.",
      },
      { property: "og:title", content: "Planos — EVORA" },
      {
        property: "og:description",
        content: "Planos do ecossistema EVORA.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PlanosPage,
});

function PlanosPage() {
  const { data: plans } = useSuspenseQuery(publicPlansOptions());

  return (
    <SiteShell>
      <section className="section-wrap">
        <InstitutionalHeader
          eyebrow="MODELO COMERCIAL · PLANOS EVORA"
          title="Planos do ecossistema EVORA."
          description="Os planos abaixo são gerenciados dinamicamente no painel administrativo da plataforma e refletem imediatamente alterações de valores, recursos e disponibilidade."
        />

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {plans.map((plan) => {
            const featureList = Array.isArray(plan.features)
              ? plan.features.map((f) => String(f))
              : [];
            const priceLabel =
              plan.is_custom_price || plan.price_cents === null
                ? "Sob consulta"
                : `${formatBrlFromCents(plan.price_cents)}${
                    plan.billing_interval === "yearly" ? "/ano" : "/mês"
                  }`;

            return (
              <article
                key={plan.id}
                className={`flex flex-col justify-between rounded-xl border p-6 ${
                  plan.highlighted ? "border-primary bg-card shadow-sm" : "border-border bg-card"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs tracking-widest text-cyan-300">
                      {plan.name}
                    </span>
                    {plan.highlighted && (
                      <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-primary">
                        Destaque
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 font-display text-2xl font-semibold">{priceLabel}</h2>
                  {plan.tagline && (
                    <p className="mt-1 text-sm font-medium text-foreground">{plan.tagline}</p>
                  )}
                  {plan.description && (
                    <p className="mt-2 text-xs leading-5 text-muted-foreground">
                      {plan.description}
                    </p>
                  )}
                  <ul className="mt-4 list-disc space-y-2 pl-4 text-xs leading-6 text-muted-foreground">
                    {featureList.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>

                <Button asChild variant="outline" size="sm" className="mt-6 w-full">
                  <Link to="/contato">
                    Solicitar demonstração <ArrowRight />
                  </Link>
                </Button>
              </article>
            );
          })}
        </div>

        <article className="mt-10 rounded-xl border border-border bg-card p-6">
          <h2 className="font-display text-xl font-semibold">Fontes de receita previstas</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-7 text-muted-foreground">
            {REVENUE_STREAMS.map((stream) => (
              <li key={stream}>{stream}</li>
            ))}
          </ul>
        </article>
      </section>
    </SiteShell>
  );
}
