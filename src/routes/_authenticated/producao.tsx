import { createFileRoute, Link } from "@tanstack/react-router";
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { SiteShell } from "@/components/brand/site-shell";
import { OrgNav } from "@/components/layout/org-nav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatBrlFromCents } from "@/modules/finance/schemas";
import { listOrganizations } from "@/lib/organizations.functions";
import {
  createProductionProject,
  createServiceRequest,
  getProductionOverview,
  updateProductionProjectStatus,
} from "@/lib/production.functions";
import {
  PRODUCTION_PROJECT_STATUSES,
  createProductionProjectSchema,
  createServiceRequestSchema,
} from "@/modules/production/schemas";

const orgsQueryOptions = () =>
  queryOptions({ queryKey: ["organizations"], queryFn: () => listOrganizations(), retry: false });

export const Route = createFileRoute("/_authenticated/producao")({
  validateSearch: z.object({ org: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(orgsQueryOptions()),
  head: () => ({
    meta: [{ title: "EVORA Production — EVORA" }, { name: "robots", content: "noindex" }],
  }),
  component: ProductionPage,
});

function ProductionPage() {
  const { data: organizations } = useSuspenseQuery(orgsQueryOptions());
  const { org } = Route.useSearch();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState("");

  const selectedOrg =
    organizations.find((item) => item.id === org) ??
    (organizations.length === 1 ? organizations[0] : undefined);

  const fetchOverview = useServerFn(getProductionOverview);
  const requestFn = useServerFn(createServiceRequest);
  const projectFn = useServerFn(createProductionProject);
  const updateProjectFn = useServerFn(updateProductionProjectStatus);

  const overviewQuery = useQuery({
    queryKey: ["production-overview", selectedOrg?.id],
    queryFn: () => fetchOverview({ data: { organizationId: selectedOrg!.id } }),
    enabled: Boolean(selectedOrg?.id),
    retry: false,
  });

  const invalidateProduction = () =>
    queryClient.invalidateQueries({ queryKey: ["production-overview", selectedOrg?.id] });

  const requestMutation = useMutation({
    mutationFn: requestFn,
    onSuccess: async () => {
      setFeedback("Solicitação de produção registrada.");
      await invalidateProduction();
    },
    onError: (err) =>
      setFeedback(err instanceof Error ? err.message : "Erro ao solicitar serviço."),
  });

  const projectMutation = useMutation({
    mutationFn: projectFn,
    onSuccess: async () => {
      setFeedback("Projeto executivo criado.");
      await invalidateProduction();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao criar projeto."),
  });

  const projectStatusMutation = useMutation({
    mutationFn: updateProjectFn,
    onSuccess: async () => {
      await invalidateProduction();
    },
  });

  const overview = overviewQuery.data;

  function handleRequestSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const rawService = String(fd.get("serviceId") ?? "").trim();
    const rawEvent = String(fd.get("eventId") ?? "").trim();
    const candidate: Record<string, unknown> = {
      organizationId: selectedOrg.id,
      title: String(fd.get("title") ?? "").trim(),
      brief: String(fd.get("brief") ?? "").trim(),
    };
    if (rawService) candidate["serviceId"] = rawService;
    if (rawEvent) candidate["eventId"] = rawEvent;

    const parsed = createServiceRequestSchema.safeParse(candidate);
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Solicitação inválida.");
      return;
    }
    requestMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  function handleProjectSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const rawEvent = String(fd.get("eventId") ?? "").trim();
    const rawScope = String(fd.get("scopeSummary") ?? "").trim();
    const candidate: Record<string, unknown> = {
      organizationId: selectedOrg.id,
      title: String(fd.get("title") ?? "").trim(),
    };
    if (rawEvent) candidate["eventId"] = rawEvent;
    if (rawScope) candidate["scopeSummary"] = rawScope;

    const parsed = createProductionProjectSchema.safeParse(candidate);
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Projeto inválido.");
      return;
    }
    projectMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  return (
    <SiteShell>
      <section className="section-wrap space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="eyebrow">EVORA PRODUCTION · SERVIÇOS EXECUTIVOS</div>
            <h1 className="mt-3 font-display text-3xl font-semibold">
              {selectedOrg ? `Produção · ${selectedOrg.name}` : "EVORA Production"}
            </h1>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/organizacoes" search={selectedOrg ? { org: selectedOrg.id } : {}}>
              Voltar às organizações
            </Link>
          </Button>
        </div>

        <OrgNav
          organizationId={selectedOrg?.id}
          organizationName={selectedOrg?.name}
          active="producao"
        />

        {feedback && (
          <p role="status" className="text-sm font-medium">
            {feedback}
          </p>
        )}

        {!selectedOrg ? (
          <p className="text-muted-foreground">
            Selecione uma organização em{" "}
            <Link to="/organizacoes" className="underline">
              Organizações
            </Link>
            .
          </p>
        ) : overviewQuery.isLoading ? (
          <p className="text-sm text-muted-foreground">Carregando serviços de produção…</p>
        ) : (
          overview && (
            <div className="grid gap-8 lg:grid-cols-2">
              <section className="space-y-4 rounded-lg border border-border bg-card p-5">
                <h2 className="font-display text-xl font-semibold">
                  Catálogo de Serviços Profissionais
                </h2>
                <ul className="space-y-2 text-sm">
                  {overview.catalog.map((svc) => (
                    <li key={svc.id} className="rounded border border-border p-3">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{svc.name}</span>
                        <span className="font-mono text-xs text-muted-foreground">
                          {svc.base_price_cents !== null
                            ? `A partir de ${formatBrlFromCents(svc.base_price_cents)}`
                            : "Sob consulta"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{svc.description}</p>
                    </li>
                  ))}
                </ul>

                {overview.canManage && (
                  <form
                    onSubmit={handleRequestSubmit}
                    className="space-y-2 border-t border-border pt-4"
                  >
                    <h3 className="text-sm font-medium">Solicitar Produção / Assessoria</h3>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        name="serviceId"
                        className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                      >
                        <option value="">Serviço (opcional)</option>
                        {overview.catalog.map((svc) => (
                          <option key={svc.id} value={svc.id}>
                            {svc.name}
                          </option>
                        ))}
                      </select>
                      <select
                        name="eventId"
                        className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                      >
                        <option value="">Evento (opcional)</option>
                        {overview.events.map((ev) => (
                          <option key={ev.id} value={ev.id}>
                            {ev.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Input name="title" placeholder="Título da solicitação *" required />
                    <textarea
                      name="brief"
                      rows={3}
                      placeholder="Briefing e escopo desejado *"
                      required
                      className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                    <Button type="submit" size="sm">
                      Enviar solicitação
                    </Button>
                  </form>
                )}
              </section>

              <section className="space-y-4 rounded-lg border border-border bg-card p-5">
                <h2 className="font-display text-xl font-semibold">
                  Solicitações e Projetos Executivos
                </h2>
                <ul className="space-y-2 text-sm">
                  {overview.requests.map((req) => (
                    <li key={req.id} className="rounded border border-border p-3">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{req.title}</span>
                        <span className="font-mono text-xs">{req.status}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {req.service_catalog?.name ?? "Serviço personalizado"}
                        {req.events?.title ? ` · ${req.events.title}` : ""}
                      </div>
                    </li>
                  ))}
                </ul>

                {overview.canManage && (
                  <form
                    onSubmit={handleProjectSubmit}
                    className="space-y-2 border-t border-border pt-4"
                  >
                    <h3 className="text-sm font-medium">Novo Projeto Executivo</h3>
                    <select
                      name="eventId"
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    >
                      <option value="">Vincular a evento (opcional)</option>
                      {overview.events.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.title}
                        </option>
                      ))}
                    </select>
                    <Input name="title" placeholder="Título do projeto *" required />
                    <Input name="scopeSummary" placeholder="Resumo do escopo" />
                    <Button type="submit" size="sm" variant="outline">
                      Criar projeto
                    </Button>
                  </form>
                )}

                <ul className="space-y-2 border-t border-border pt-4 text-sm">
                  {overview.projects.map((proj) => (
                    <li
                      key={proj.id}
                      className="flex items-center justify-between gap-2 rounded border border-border p-2"
                    >
                      <div>
                        <div className="font-medium">{proj.title}</div>
                        <div className="text-xs text-muted-foreground">
                          {proj.events?.title ?? "Sem evento"}
                        </div>
                      </div>
                      <select
                        value={proj.status}
                        onChange={(e) =>
                          projectStatusMutation.mutate({
                            data: {
                              id: proj.id,
                              status: e.target
                                .value as (typeof PRODUCTION_PROJECT_STATUSES)[number],
                            },
                          })
                        }
                        className="h-8 rounded border border-input bg-background px-2 text-xs"
                      >
                        {PRODUCTION_PROJECT_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )
        )}
      </section>
    </SiteShell>
  );
}
