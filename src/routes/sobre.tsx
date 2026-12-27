import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { SiteShell } from "@/components/brand/site-shell";
import { InstitutionalHeader } from "@/components/institutional/page-header";
import { Button } from "@/components/ui/button";
import { PRODUCTS } from "@/lib/evora-products";

const SEGMENTS = [
  "Eventos corporativos",
  "Congressos e seminários",
  "Feiras e exposições",
  "Eventos esportivos",
  "Corridas de rua",
  "Festivais e shows",
  "Eventos culturais",
  "Eventos educacionais",
  "Eventos sociais",
  "Eventos religiosos",
  "Eventos institucionais",
  "Eventos gastronômicos",
  "Workshops e treinamentos",
  "Eventos beneficentes",
  "Eventos híbridos e digitais",
];

export const Route = createFileRoute("/sobre")({
  head: () => ({
    meta: [
      { title: "Sobre — EVORA" },
      {
        name: "description",
        content: "Conheça o propósito, os segmentos e o estágio real de desenvolvimento da EVORA.",
      },
      { property: "og:title", content: "Sobre — EVORA" },
      {
        property: "og:description",
        content: "O ecossistema completo de eventos, construído por fases.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SobrePage,
});

function SobrePage() {
  return (
    <SiteShell>
      <section className="section-wrap">
        <InstitutionalHeader
          eyebrow="SOBRE A EVORA"
          title="Uma arquitetura para conectar toda a cadeia de eventos."
          description="A EVORA nasce para reduzir a fragmentação operacional entre planejamento, orçamentos, fornecedores, patrocinadores, ingressos, credenciamento e financeiro — em uma única plataforma modular."
          notice="Plataforma em homologação técnica: exibimos apenas métricas reais registradas no banco e integrações com credenciais devidamente configuradas."
        />

        <div className="grid gap-6 md:grid-cols-3">
          <article className="rounded-xl border border-border bg-card p-6">
            <h2 className="font-display text-lg font-semibold">Posicionamento</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              O ecossistema completo de eventos. Tudo para seu evento acontecer, em um só lugar.
            </p>
          </article>
          <article className="rounded-xl border border-border bg-card p-6">
            <h2 className="font-display text-lg font-semibold">Assinatura</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              Planeje. Conecte. Gerencie. Monetize.
            </p>
          </article>
          <article className="rounded-xl border border-border bg-card p-6">
            <h2 className="font-display text-lg font-semibold">Construção por fases</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              Cada fase (0 a 11) exige validação técnica, testes e aprovação explícita antes da
              próxima entrega.
            </p>
          </article>
        </div>

        <section className="mt-14">
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            Quatro produtos integrados
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">
            Todos compartilham autenticação única, organizações, permissões e banco de dados — sem
            aplicações desconectadas.
          </p>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {PRODUCTS.map((product) => (
              <article
                key={product.slug}
                className="flex flex-col justify-between rounded-xl border border-border bg-card p-6"
              >
                <div>
                  <span className="font-mono text-xs text-muted-foreground">{product.number}</span>
                  <h3 className="mt-2 font-display text-xl font-semibold">{product.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">{product.summary}</p>
                  <p className="mt-4 text-xs text-highlight">{product.phase}</p>
                </div>
                <div className="mt-5">
                  <Button asChild variant="outline" size="sm">
                    <Link to="/produtos/$slug" params={{ slug: product.slug }}>
                      Ver escopo planejado <ArrowRight />
                    </Link>
                  </Button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-14 border-t border-border pt-10">
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            Segmentos previstos
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">
            A arquitetura foi planejada para aceitar novos formatos de evento sem reconstrução da
            plataforma.
          </p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {SEGMENTS.map((segment) => (
              <li
                key={segment}
                className="rounded-full border border-border bg-card px-4 py-1.5 text-xs text-muted-foreground"
              >
                {segment}
              </li>
            ))}
          </ul>
        </section>
      </section>
    </SiteShell>
  );
}
