import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { SiteShell } from "@/components/brand/site-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatBrlFromCents } from "@/modules/finance/schemas";
import { getPublicEventBySlug } from "@/lib/portal.functions";

const publicEventOptions = (slug: string) =>
  queryOptions({
    queryKey: ["public-event", slug],
    queryFn: () => getPublicEventBySlug({ data: { slug } }),
    retry: false,
  });

export const Route = createFileRoute("/e/$slug")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(publicEventOptions(params.slug)),
  head: () => ({
    meta: [{ title: "Evento — EVORA" }],
  }),
  component: PublicEventDetailPage,
});

function PublicEventDetailPage() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(publicEventOptions(slug));
  const [bibFilter, setBibFilter] = useState("");

  if (!data) {
    return (
      <SiteShell>
        <section className="section-wrap">
          <h1 className="font-display text-2xl font-semibold">Evento não encontrado</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Este evento não está publicado ou não é público.
          </p>
          <Button asChild variant="outline" size="sm" className="mt-4">
            <Link to="/e">Ver eventos públicos</Link>
          </Button>
        </section>
      </SiteShell>
    );
  }

  return (
    <SiteShell>
      <section className="section-wrap space-y-10">
        <div>
          <div className="eyebrow">{data.event.event_categories?.name ?? "EVENTO EVORA"}</div>
          <h1 className="mt-3 font-display text-3xl font-semibold">{data.event.title}</h1>
          {data.event.starts_at && (
            <p className="mt-2 font-mono text-sm text-muted-foreground">
              {new Date(data.event.starts_at).toLocaleString("pt-BR")}
            </p>
          )}
          {data.event.description && (
            <p className="mt-4 max-w-3xl text-sm leading-7 text-muted-foreground">
              {data.event.description}
            </p>
          )}
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <section className="space-y-4 rounded-xl border border-border bg-card p-6">
            <h2 className="font-display text-xl font-semibold">Ingressos e Inscrições</h2>
            {data.ticketTypes.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum lote ativo no momento.</p>
            ) : (
              <ul className="space-y-3 text-sm">
                {data.ticketTypes.map((tt) => (
                  <li
                    key={tt.id}
                    className="flex items-center justify-between rounded border border-border p-3"
                  >
                    <div>
                      <div className="font-medium">{tt.name}</div>
                      {tt.remainingStock !== null && (
                        <div className="text-xs text-muted-foreground">
                          Restantes: {tt.remainingStock}
                        </div>
                      )}
                    </div>
                    <span className="font-mono">
                      {tt.price_cents === 0 ? "Gratuito" : formatBrlFromCents(tt.price_cents)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <Button asChild size="sm">
              <Link to="/auth">Entrar para emitir ingresso</Link>
            </Button>
          </section>

          <section className="space-y-4 rounded-xl border border-border bg-card p-6">
            <h2 className="font-display text-xl font-semibold">Locais e Programação</h2>
            {data.locations.map((loc) => (
              <div key={loc.id} className="rounded border border-border p-3 text-sm">
                <div className="font-medium">{loc.name}</div>
                <div className="text-xs text-muted-foreground">
                  {loc.city ?? ""} {loc.address_line ? `· ${loc.address_line}` : ""}
                </div>
              </div>
            ))}
            <ul className="space-y-2 text-sm">
              {data.schedules.map((sch) => (
                <li key={sch.id} className="rounded border border-border p-3">
                  <div className="font-medium">{sch.title}</div>
                  <div className="font-mono text-xs text-muted-foreground">
                    {new Date(sch.starts_at).toLocaleString("pt-BR")}
                    {sch.speaker_or_owner ? ` · ${sch.speaker_or_owner}` : ""}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {data.galleries.length > 0 && (
          <section className="space-y-4 rounded-xl border border-border bg-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-display text-xl font-semibold">
                Galerias de Fotos (Busca por Nº de Peito)
              </h2>
              <Input
                value={bibFilter}
                onChange={(e) => setBibFilter(e.target.value)}
                placeholder="Filtrar por nº de peito…"
                className="max-w-xs"
              />
            </div>
            {data.galleries.map((gal) => {
              const filteredAssets = (gal.photo_assets ?? []).filter(
                (a) => !bibFilter.trim() || (a.bib_tag ?? "").includes(bibFilter.trim()),
              );
              return (
                <div key={gal.id} className="space-y-2">
                  <h3 className="font-medium">{gal.title}</h3>
                  <ul className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 text-xs">
                    {filteredAssets.map((a) => (
                      <li key={a.id} className="rounded border border-border p-3">
                        <div className="font-medium">{a.title}</div>
                        <div className="text-muted-foreground">
                          {a.bib_tag ? `Peito #${a.bib_tag} · ` : ""}
                          {a.price_cents === 0 ? "Gratuita" : formatBrlFromCents(a.price_cents)}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </section>
        )}
      </section>
    </SiteShell>
  );
}
