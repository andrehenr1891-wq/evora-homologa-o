import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Layers,
  MapPin,
  Network,
  ShieldCheck,
  Sparkles,
  Store,
  Ticket,
} from "lucide-react";
import { useState } from "react";
import { SiteShell } from "@/components/brand/site-shell";
import { Button } from "@/components/ui/button";
import { PRODUCTS, type ProductSlug } from "@/lib/evora-products";
import { listFeaturedPublicEvents } from "@/lib/portal.functions";
import { formatBrlFromCents } from "@/modules/finance/schemas";

const featuredEventsOptions = () =>
  queryOptions({
    queryKey: ["home-featured-events"],
    queryFn: () => listFeaturedPublicEvents(),
    retry: false,
  });

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(featuredEventsOptions()),
  head: () => ({
    meta: [
      { title: "EVORA — O ecossistema completo de eventos" },
      {
        name: "description",
        content:
          "Planeje, conecte, gerencie e monetize. Tudo para seu evento acontecer, em um só lugar: EVORA Platform, Tickets, Market e Production.",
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
  const { data: featuredEvents } = useSuspenseQuery(featuredEventsOptions());
  const [bannerIndex, setBannerIndex] = useState(0);

  const activeBanner =
    featuredEvents.length > 0 ? featuredEvents[bannerIndex % featuredEvents.length] : null;

  return (
    <SiteShell>
      {/* Área superior de Banners e Divulgação de Eventos em Destaque */}
      <section className="mx-auto max-w-[1136px] px-4 pt-6 sm:px-8">
        {activeBanner ? (
          <div className="relative overflow-hidden rounded-2xl border border-cyan-500/30 bg-slate-900/90">
            <div className="grid items-center gap-6 md:grid-cols-5">
              <div className="relative h-52 w-full bg-slate-950 md:col-span-2 md:h-64">
                {activeBanner.banner_url ? (
                  <img
                    src={activeBanner.banner_url}
                    alt={activeBanner.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950">
                    <Ticket size={40} className="text-cyan-400" />
                  </div>
                )}
                <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-cyan-500 px-3 py-1 text-[11px] font-semibold text-slate-950">
                  <Sparkles size={12} /> Evento em Destaque
                </span>
              </div>
              <div className="space-y-3 p-6 md:col-span-3">
                <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-cyan-300">
                  <span>{activeBanner.event_categories?.name ?? "Evento Público"}</span>
                  {activeBanner.starts_at && (
                    <span className="inline-flex items-center gap-1 text-slate-300">
                      <CalendarDays size={13} />
                      {new Date(activeBanner.starts_at).toLocaleDateString("pt-BR")}
                    </span>
                  )}
                  {activeBanner.event_locations?.[0]?.city && (
                    <span className="inline-flex items-center gap-1 text-slate-300">
                      <MapPin size={13} />
                      {activeBanner.event_locations[0].city}
                    </span>
                  )}
                </div>
                <h2 className="font-display text-2xl font-bold text-slate-50">
                  {activeBanner.title}
                </h2>
                <p className="line-clamp-2 text-sm text-slate-300">
                  {activeBanner.featured_tagline ||
                    activeBanner.description ||
                    "Garanta seu ingresso oficial com QR Code na EVORA Tickets."}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Button asChild size="sm">
                    <Link to="/e/$slug" params={{ slug: activeBanner.slug }}>
                      Garantir Ingresso <ArrowRight size={15} />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link to="/ingressos">Ver toda a Ticketeria</Link>
                  </Button>
                  {(() => {
                    const activePrices = (activeBanner.ticket_types ?? [])
                      .filter((t) => t.active)
                      .map((t) => t.price_cents);
                    if (activePrices.length === 0) return null;
                    const minPrice = Math.min(...activePrices);
                    return (
                      <span className="font-mono text-xs text-cyan-200">
                        {minPrice === 0
                          ? "Entrada Gratuita"
                          : `A partir de ${formatBrlFromCents(minPrice)}`}
                      </span>
                    );
                  })()}
                </div>
              </div>
            </div>
            {featuredEvents.length > 1 && (
              <div className="flex items-center justify-between border-t border-slate-800 px-6 py-2 text-xs text-slate-400">
                <span>
                  Destaque {(bannerIndex % featuredEvents.length) + 1} de {featuredEvents.length}
                </span>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Banner anterior"
                    onClick={() =>
                      setBannerIndex(
                        (prev) => (prev - 1 + featuredEvents.length) % featuredEvents.length,
                      )
                    }
                  >
                    <ChevronLeft size={16} />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Próximo banner"
                    onClick={() => setBannerIndex((prev) => (prev + 1) % featuredEvents.length)}
                  >
                    <ChevronRight size={16} />
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-cyan-500/25 bg-gradient-to-r from-slate-900 via-slate-900 to-cyan-950/60 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
                <Ticket size={20} />
              </div>
              <div>
                <div className="font-display text-sm font-semibold text-slate-100">
                  Ticketeria Pública EVORA &amp; Vitrine de Eventos
                </div>
                <p className="text-xs text-slate-400">
                  Compre ingressos com QR Code ou publique seu evento para aparecer nos banners em
                  destaque.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm">
                <Link to="/ingressos">
                  Acessar Ticketeria <ArrowRight size={14} />
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/auth" search={{ mode: "cadastro", perfil: "comprador" }}>
                  Conta de Comprador
                </Link>
              </Button>
            </div>
          </div>
        )}
      </section>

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
            gerenciar e monetizar — da vitrine pública de ingressos ao check-in em campo.
          </p>
          <div className="hero-actions">
            <Button asChild size="lg">
              <Link to="/ingressos">
                Comprar Ingressos <Ticket />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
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
        </div>
        <div className="hero-visual">
          <img
            src="/images/evora-plateia.jpg"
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
            Quatro produtos integrados que compartilham organizações, identidade, finanças e dados
            em tempo real. Sem fragmentar a operação do seu evento.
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
        <div className="eyebrow">PARA PARTICIPANTES E PRODUTORAS</div>
        <h2>
          Compre com segurança.
          <br />
          <span>Gerencie em escala.</span>
        </h2>
        <p>
          Participantes acessam ingressos, QR Codes e galerias em um só lugar. Organizadores contam
          com orçamento, patrocinadores, marketplace, esportes, white-label e BI preditivo.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link to="/ingressos">
              Explorar Ticketeria <Ticket />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/auth" search={{ mode: "cadastro", perfil: "comprador" }}>
              Criar conta de comprador <ArrowRight />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/auth" search={{ mode: "cadastro", perfil: "organizador" }}>
              Criar conta de produtora <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}
