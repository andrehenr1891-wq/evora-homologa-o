import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { SiteShell } from "@/components/brand/site-shell";
import { InstitutionalHeader } from "@/components/institutional/page-header";
import { Button } from "@/components/ui/button";
import { listPublishedPublicEvents } from "@/lib/portal.functions";

const publicEventsOptions = () =>
  queryOptions({
    queryKey: ["public-events-directory"],
    queryFn: () => listPublishedPublicEvents(),
    retry: false,
  });

export const Route = createFileRoute("/e/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(publicEventsOptions()),
  head: () => ({
    meta: [
      { title: "Eventos Públicos — EVORA" },
      { name: "description", content: "Explore eventos publicados na plataforma EVORA." },
    ],
  }),
  component: PublicEventsDirectoryPage,
});

function PublicEventsDirectoryPage() {
  const { data } = useSuspenseQuery(publicEventsOptions());
  const events = data.events;

  return (
    <SiteShell>
      <section className="section-wrap">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <InstitutionalHeader
            eyebrow="PORTAL PÚBLICO · EVORA"
            title="Eventos publicados."
            description="Eventos públicos ativos na plataforma EVORA com programação, locais e ingressos."
          />
          <Button asChild size="sm">
            <Link to="/ingressos">Ir para Ticketeria com filtros</Link>
          </Button>
        </div>

        {events.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhum evento público publicado neste momento.
          </p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => (
              <article
                key={ev.id}
                className="flex flex-col justify-between rounded-xl border border-border bg-card p-6"
              >
                <div>
                  <div className="font-mono text-xs text-cyan-300">
                    {ev.event_categories?.name ?? "Evento"}
                  </div>
                  <h2 className="mt-2 font-display text-xl font-semibold">{ev.title}</h2>
                  {ev.starts_at && (
                    <p className="mt-1 font-mono text-xs text-muted-foreground">
                      {new Date(ev.starts_at).toLocaleString("pt-BR")}
                    </p>
                  )}
                  {ev.description && (
                    <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">
                      {ev.description}
                    </p>
                  )}
                </div>
                <Button asChild size="sm" className="mt-5 w-full">
                  <Link to="/e/$slug" params={{ slug: ev.slug }}>
                    Ver evento e ingressos
                  </Link>
                </Button>
              </article>
            ))}
          </div>
        )}
      </section>
    </SiteShell>
  );
}
