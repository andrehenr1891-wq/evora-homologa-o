import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Ticket,
  Store,
  Sparkles,
  Layers,
  ShieldCheck,
  Network,
} from "lucide-react";
import { SiteShell } from "@/components/brand/site-shell";
import { Button } from "@/components/ui/button";
import { PRODUCTS, type ProductSlug } from "@/lib/evora-products";
import audience from "@/assets/evora-plateia.webp.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "EVORA — O ecossistema completo de eventos" },
      {
        name: "description",
        content:
          "Planeje, conecte, gerencie e monetize. Conheça a proposta do ecossistema EVORA, em desenvolvimento.",
      },
      { property: "og:title", content: "EVORA — O ecossistema completo de eventos" },
      { property: "og:description", content: "Quatro produtos. Uma visão integrada para eventos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const PRODUCT_ICONS: Record<ProductSlug, typeof CalendarDays> = {
  platform: CalendarDays,
  tickets: Ticket,
  market: Store,
  production: Sparkles,
};

function Home() {
  return (
    <SiteShell>
      <section className="home-hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <span /> EVENTOS. CONEXÕES. POSSIBILIDADES.
          </div>
          <h1>
            Um universo de
            <br />
            possibilidades.
            <br />
            <span>Um só ecossistema.</span>
          </h1>
          <p>
            Tudo para seu evento acontecer, em um só lugar. Uma nova forma de planejar, conectar,
            gerenciar e monetizar.
          </p>
          <div className="hero-actions">
            <Button asChild size="lg">
              <a href="#ecossistema">
                Explore a EVORA <ArrowRight />
              </a>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/contato">
                Solicitar demonstração <ArrowUpRight />
              </Link>
            </Button>
          </div>
          <div className="development-note">
            <span /> Fase 1 em desenvolvimento · Recursos ainda não disponíveis
          </div>
        </div>
        <div className="hero-visual">
          <img
            src={audience.url}
            alt="Plateia e iluminação de um evento, imagem ilustrativa"
            width="1200"
            height="800"
            fetchPriority="high"
          />
          <div className="image-shade" />
          <div className="visual-top">
            CONECTANDO PESSOAS.
            <br />
            IMPULSIONANDO EVENTOS.
          </div>
          <div className="visual-brand">
            <img src="/brand/evora-simbolo.svg" alt="" width="112" height="112" />
            <p>
              O ecossistema completo
              <br />
              de <strong>eventos.</strong>
            </p>
          </div>
          <div className="visual-bottom">
            <span>UMA VISÃO. QUATRO PRODUTOS.</span>
            <Network size={22} />
          </div>
        </div>
      </section>
      <section className="principles-strip" aria-label="Princípios da plataforma">
        <div>
          <Layers />
          <span>Uma visão integrada</span>
        </div>
        <div>
          <Network />
          <span>Conexões que fazem acontecer</span>
        </div>
        <div>
          <ShieldCheck />
          <span>Segurança desde a fundação</span>
        </div>
      </section>
      <section className="section-wrap" id="ecossistema">
        <div className="section-heading">
          <div>
            <div className="eyebrow">O ECOSSISTEMA EVORA</div>
            <h2>
              Cada parte importa.
              <br />
              <span>Juntas, transformam.</span>
            </h2>
          </div>
          <p>
            Quatro produtos planejados para compartilhar organizações, acesso e informação. Sem
            fragmentar a operação do seu evento.
          </p>
        </div>
        <div className="product-grid">
          {PRODUCTS.map((p) => {
            const Icon = PRODUCT_ICONS[p.slug];
            return (
              <Link
                key={p.slug}
                to="/produtos/$slug"
                params={{ slug: p.slug }}
                className="product-card block transition-colors hover:border-highlight"
              >
                <div className="product-top">
                  <Icon size={27} />
                  <span>{p.number}</span>
                </div>
                <h3>
                  EVORA <strong>{p.name}</strong>
                </h3>
                <h4>{p.tagline}</h4>
                <p>{p.summary}</p>
                <div className="product-status">{p.phase}</div>
              </Link>
            );
          })}
        </div>
      </section>
      <section className="vision-section section-wrap">
        <div className="eyebrow">DA VISÃO À REALIDADE</div>
        <h2>
          Construir com propósito.
          <br />
          <span>Evoluir com responsabilidade.</span>
        </h2>
        <p>
          A EVORA está sendo desenvolvida por fases, com validação antes de cada avanço. O
          planejamento foi aprovado; a fundação está em andamento. Módulos futuros não são
          anunciados como recursos prontos.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild variant="outline">
            <Link to="/sobre">
              Saiba mais sobre a EVORA <ArrowRight />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/auth">
              Acessar conta <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}
