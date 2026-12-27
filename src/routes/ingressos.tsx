import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { CalendarDays, MapPin, Search, Sparkles, Ticket } from "lucide-react";
import { useMemo, useState } from "react";
import { SiteShell } from "@/components/brand/site-shell";
import { InstitutionalHeader } from "@/components/institutional/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatBrlFromCents } from "@/modules/finance/schemas";
import { stripHtmlToText } from "@/lib/sanitize-html";
import { listPublishedPublicEvents } from "@/lib/portal.functions";

const publicTicketingOptions = () =>
  queryOptions({
    queryKey: ["public-events-directory"],
    queryFn: () => listPublishedPublicEvents(),
    retry: false,
  });

export const Route = createFileRoute("/ingressos")({
  loader: ({ context }) => context.queryClient.ensureQueryData(publicTicketingOptions()),
  head: () => ({
    meta: [
      { title: "Ticketeria Pública & Ingressos — EVORA" },
      {
        name: "description",
        content:
          "Encontre eventos publicados na EVORA, compare lotes, aplique cupons e garanta seus ingressos com QR Code.",
      },
    ],
  }),
  component: PublicTicketingPage,
});

function PublicTicketingPage() {
  const { data } = useSuspenseQuery(publicTicketingOptions());
  const [searchTerm, setSearchTerm] = useState("");
  const [categorySlug, setCategorySlug] = useState("all");
  const [priceFilter, setPriceFilter] = useState<"all" | "free" | "paid">("all");

  const filteredEvents = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return data.events.filter((ev) => {
      const catSlug = ev.event_categories?.slug ?? "";
      if (categorySlug !== "all" && catSlug !== categorySlug) return false;

      const activePrices = (ev.ticket_types ?? [])
        .filter((t) => t.active)
        .map((t) => t.price_cents);
      const minPrice = activePrices.length > 0 ? Math.min(...activePrices) : null;

      if (priceFilter === "free" && minPrice !== 0) return false;
      if (priceFilter === "paid" && (minPrice === null || minPrice === 0)) return false;

      if (!query) return true;
      const cityText = (ev.event_locations ?? [])
        .map((loc) => `${loc.city ?? ""} ${loc.state ?? ""}`)
        .join(" ")
        .toLowerCase();
      return (
        ev.title.toLowerCase().includes(query) ||
        (ev.description ?? "").toLowerCase().includes(query) ||
        cityText.includes(query)
      );
    });
  }, [data.events, searchTerm, categorySlug, priceFilter]);

  return (
    <SiteShell>
      <section className="section-wrap space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <InstitutionalHeader
            eyebrow="EVORATICKETS · VITRINE PÚBLICA"
            title="Ingressos e experiências ao vivo."
            description="Explore eventos publicados, filtre por categoria ou cidade e garanta seus ingressos digitais com emissão instantânea de QR Code."
          />
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm">
              <Link
                to="/auth"
                search={{ mode: "cadastro", perfil: "comprador", redirectTo: "/ingressos" }}
              >
                Criar Conta
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/auth" search={{ redirectTo: "/ingressos" }}>
                Entrar
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-3 rounded-2xl border border-border bg-card p-4 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por evento, cidade ou tema…"
              className="pl-9"
              aria-label="Buscar eventos"
            />
          </div>
          <select
            aria-label="Filtrar por categoria"
            value={categorySlug}
            onChange={(e) => setCategorySlug(e.target.value)}
            className="h-9 rounded-md border border-border bg-background px-3 text-sm text-foreground"
          >
            <option value="all">Todas as categorias</option>
            {data.categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Filtrar por preço"
            value={priceFilter}
            onChange={(e) => setPriceFilter(e.target.value as "all" | "free" | "paid")}
            className="h-9 rounded-md border border-border bg-background px-3 text-sm text-foreground"
          >
            <option value="all">Gratuitos e pagos</option>
            <option value="free">Somente gratuitos</option>
            <option value="paid">Somente pagos</option>
          </select>
        </div>

        {filteredEvents.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <Ticket className="mx-auto mb-3 text-highlight" size={28} />
            <h2 className="font-display text-lg font-semibold">
              Nenhum evento encontrado com os filtros atuais
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Limpe a busca ou publique um evento na plataforma para exibi-lo na ticketeria pública.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {(searchTerm || categorySlug !== "all" || priceFilter !== "all") && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchTerm("");
                    setCategorySlug("all");
                    setPriceFilter("all");
                  }}
                >
                  Limpar filtros
                </Button>
              )}
              <Button asChild size="sm">
                <Link to="/auth" search={{ mode: "cadastro", perfil: "organizador" }}>
                  Publicar meu evento
                </Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((ev) => {
              const activePrices = (ev.ticket_types ?? [])
                .filter((t) => t.active)
                .map((t) => t.price_cents);
              const minPrice = activePrices.length > 0 ? Math.min(...activePrices) : null;
              const firstLocation = ev.event_locations?.[0];

              return (
                <article
                  key={ev.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-highlight"
                >
                  <div>
                    <div className="relative h-40 w-full overflow-hidden bg-slate-900">
                      {ev.banner_url ? (
                        <img
                          src={ev.banner_url}
                          alt={ev.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-cyan-950">
                          <Ticket size={32} className="text-cyan-400/70" />
                        </div>
                      )}
                      {ev.featured && (
                        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-cyan-500/90 px-2.5 py-0.5 text-[11px] font-semibold text-slate-950">
                          <Sparkles size={12} /> Destaque
                        </span>
                      )}
                    </div>
                    <div className="p-5">
                      <div className="flex items-center justify-between gap-2 font-mono text-xs text-cyan-300">
                        <span>{ev.event_categories?.name ?? "Evento"}</span>
                        <span>
                          {minPrice === null
                            ? "Em breve"
                            : minPrice === 0
                              ? "Gratuito"
                              : `A partir de ${formatBrlFromCents(minPrice)}`}
                        </span>
                      </div>
                      <h2 className="mt-2 font-display text-xl font-semibold text-foreground">
                        {ev.title}
                      </h2>
                      {ev.starts_at && (
                        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <CalendarDays size={14} />
                          {new Date(ev.starts_at).toLocaleString("pt-BR")}
                        </p>
                      )}
                      {firstLocation?.city && (
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <MapPin size={14} />
                          {firstLocation.city}
                          {firstLocation.state ? ` · ${firstLocation.state}` : ""}
                        </p>
                      )}
                      {ev.description && (
                        <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">
                          {stripHtmlToText(ev.description)}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="border-t border-border p-4">
                    <Button asChild size="sm" className="w-full">
                      <Link to="/e/$slug" params={{ slug: ev.slug }}>
                        Comprar ingresso
                      </Link>
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </SiteShell>
  );
}
