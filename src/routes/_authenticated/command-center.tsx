import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Activity, AlertTriangle, CalendarCheck, DollarSign, Ticket } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { SiteShell } from "@/components/brand/site-shell";
import { OrgNav } from "@/components/layout/org-nav";
import { formatBrlFromCents } from "@/modules/finance/schemas";
import { getCommandCenterOverview } from "@/lib/command-center.functions";
import { listOrganizations } from "@/lib/organizations.functions";

const orgsQueryOptions = () =>
  queryOptions({ queryKey: ["organizations"], queryFn: () => listOrganizations(), retry: false });

export const Route = createFileRoute("/_authenticated/command-center")({
  validateSearch: z.object({ org: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(orgsQueryOptions()),
  head: () => ({
    meta: [{ title: "Command Center & BI — EVORA" }, { name: "robots", content: "noindex" }],
  }),
  component: CommandCenterPage,
});

function CommandCenterPage() {
  const { data: organizations } = useSuspenseQuery(orgsQueryOptions());
  const { org } = Route.useSearch();
  const [healthFilter, setHealthFilter] = useState<"all" | "critical" | "attention" | "healthy">(
    "all",
  );

  const selectedOrg =
    organizations.find((item) => item.id === org) ??
    (organizations.length === 1 ? organizations[0] : undefined);

  const fetchOverview = useServerFn(getCommandCenterOverview);
  const overviewQuery = useQuery({
    queryKey: ["command-center", selectedOrg?.id],
    queryFn: () => fetchOverview({ data: { organizationId: selectedOrg!.id } }),
    enabled: Boolean(selectedOrg?.id),
    retry: false,
  });

  const data = overviewQuery.data;
  const filteredEvents = (data?.eventsHealth ?? []).filter(
    (ev) => healthFilter === "all" || ev.healthLevel === healthFilter,
  );

  return (
    <SiteShell>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-50">
              EVORA Command Center &amp; Saúde Operacional
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Central executiva consolidada em tempo real: prontidão, atrasos, fornecedores,
              contrapartidas, bilheteria e rentabilidade.
            </p>
          </div>
          {organizations.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {organizations.map((item) => (
                <Link
                  key={item.id}
                  to="/command-center"
                  search={{ org: item.id }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                    selectedOrg?.id === item.id
                      ? "border-cyan-400 bg-cyan-500/15 text-cyan-200"
                      : "border-slate-800 bg-slate-900 text-slate-300"
                  }`}
                >
                  {item.name}
                </Link>
              ))}
            </div>
          )}
        </div>

        <OrgNav active="command-center" organizationId={selectedOrg?.id} />

        {!selectedOrg ? (
          <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-300">
            Selecione ou crie uma organização em{" "}
            <Link to="/organizacoes" className="text-cyan-400 underline">
              Visão 360° &amp; Org
            </Link>{" "}
            para abrir o Command Center.
          </div>
        ) : overviewQuery.isLoading ? (
          <p className="mt-6 text-sm text-slate-400">Consolidando indicadores em tempo real…</p>
        ) : (
          <div className="mt-6 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Eventos Ativos</span>
                  <CalendarCheck size={15} className="text-cyan-400" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold text-slate-50">
                  {data?.activeEventsCount ?? 0}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  Próximos: {data?.upcomingEventsCount ?? 0}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Situação Crítica</span>
                  <AlertTriangle size={15} className="text-red-400" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold text-red-300">
                  {data?.criticalEventsCount ?? 0}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  Tarefas atrasadas: {data?.overdueTasksCount ?? 0}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Pendências Rede</span>
                  <Activity size={15} className="text-amber-400" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold text-amber-200">
                  {(data?.pendingSuppliersCount ?? 0) + (data?.pendingDeliverablesCount ?? 0)}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  Fornecedores: {data?.pendingSuppliersCount ?? 0} · Patrocínio:{" "}
                  {data?.pendingDeliverablesCount ?? 0}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Ingressos Vendidos</span>
                  <Ticket size={15} className="text-emerald-400" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold text-slate-50">
                  {data?.totalTicketsSold ?? 0}
                </div>
                <div className="mt-1 text-[11px] text-emerald-300">
                  {formatBrlFromCents(data?.totalTicketRevenueCents ?? 0)}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Orçamento Planejado</span>
                  <DollarSign size={15} className="text-cyan-400" />
                </div>
                <div className="mt-2 font-mono text-xl font-bold text-slate-50">
                  {formatBrlFromCents(data?.totalPlannedExpensesCents ?? 0)}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  Entradas pagas: {formatBrlFromCents(data?.totalRealizedFinancialCents ?? 0)}
                </div>
              </div>
            </div>

            <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-semibold text-slate-100">
                  Saúde &amp; Prontidão por Evento
                </h2>
                <select
                  aria-label="Filtrar saúde dos eventos"
                  value={healthFilter}
                  onChange={(e) =>
                    setHealthFilter(e.target.value as "all" | "critical" | "attention" | "healthy")
                  }
                  className="h-9 rounded-md border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100"
                >
                  <option value="all">Todos os eventos</option>
                  <option value="critical">Críticos (&lt; 50 pts)</option>
                  <option value="attention">Atenção (50–74 pts)</option>
                  <option value="healthy">Saudáveis (≥ 75 pts)</option>
                </select>
              </div>

              {filteredEvents.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Nenhum evento encontrado para o filtro selecionado.
                </p>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {filteredEvents.map((ev) => (
                    <article
                      key={ev.eventId}
                      className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/70 p-4 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-display text-sm font-semibold text-slate-100">
                          {ev.title}
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                            ev.healthLevel === "critical"
                              ? "bg-red-500/20 text-red-300"
                              : ev.healthLevel === "attention"
                                ? "bg-amber-500/20 text-amber-300"
                                : "bg-emerald-500/20 text-emerald-300"
                          }`}
                        >
                          Score {ev.score}/100
                        </span>
                      </div>
                      <div className="text-slate-400">
                        Ingressos: {ev.soldTickets}/{ev.totalCapacity || "-"} · Receita:{" "}
                        {formatBrlFromCents(ev.revenueCents)} · Orçamento:{" "}
                        {formatBrlFromCents(ev.plannedExpensesCents)}
                      </div>
                      <ul className="list-disc space-y-1 pl-4 text-slate-300">
                        {ev.factors.map((f) => (
                          <li key={f}>{f}</li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </SiteShell>
  );
}
