import { createFileRoute, Link } from "@tanstack/react-router";
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { z } from "zod";
import { SiteShell } from "@/components/brand/site-shell";
import { OrgNav } from "@/components/layout/org-nav";
import { Button } from "@/components/ui/button";
import { formatBrlFromCents } from "@/modules/finance/schemas";
import { listOrganizations } from "@/lib/organizations.functions";
import {
  getOrganizationSubscriptionOverview,
  requestOrganizationPlanChange,
} from "@/lib/subscriptions.functions";

const orgsQueryOptions = () =>
  queryOptions({ queryKey: ["organizations"], queryFn: () => listOrganizations(), retry: false });

export const Route = createFileRoute("/_authenticated/assinatura")({
  validateSearch: z.object({ org: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(orgsQueryOptions()),
  head: () => ({
    meta: [{ title: "Plano & Assinatura — EVORA" }, { name: "robots", content: "noindex" }],
  }),
  component: SubscriptionPage,
});

function SubscriptionPage() {
  const { data: organizations } = useSuspenseQuery(orgsQueryOptions());
  const { org } = Route.useSearch();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState("");

  const selectedOrg =
    organizations.find((item) => item.id === org) ??
    (organizations.length === 1 ? organizations[0] : undefined);

  const fetchOverview = useServerFn(getOrganizationSubscriptionOverview);
  const changePlanFn = useServerFn(requestOrganizationPlanChange);

  const overviewQuery = useQuery({
    queryKey: ["org-subscription", selectedOrg?.id],
    queryFn: () => fetchOverview({ data: { organizationId: selectedOrg!.id } }),
    enabled: Boolean(selectedOrg?.id),
    retry: false,
  });

  const changeMutation = useMutation({
    mutationFn: changePlanFn,
    onSuccess: async (res) => {
      setFeedback(
        `Solicitação de mudança para o plano ${res.planName} registrada (protocolo ${res.requestId.slice(0, 8)}).`,
      );
      await queryClient.invalidateQueries({ queryKey: ["org-subscription", selectedOrg?.id] });
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao solicitar plano."),
  });

  const overview = overviewQuery.data;

  return (
    <SiteShell>
      <section className="section-wrap space-y-8">
        <div>
          <div className="eyebrow">EVORA ASSINATURAS · PLANOS E COBRANÇAS</div>
          <h1 className="mt-3 font-display text-3xl font-semibold">
            {selectedOrg ? `Assinatura · ${selectedOrg.name}` : "Plano & Assinatura"}
          </h1>
        </div>

        <OrgNav
          organizationId={selectedOrg?.id}
          organizationName={selectedOrg?.name}
          planName={overview?.subscription?.plans?.name}
          active="assinatura"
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
          <p className="text-sm text-muted-foreground">Carregando assinatura…</p>
        ) : (
          overview && (
            <div className="space-y-8">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-lg border border-border bg-card p-4">
                  <div className="text-xs text-muted-foreground">Plano atual</div>
                  <div className="mt-1 font-display text-xl font-semibold">
                    {overview.subscription?.plans?.name ?? "FREE"}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    Status: {overview.subscription?.status ?? "active"}
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-card p-4">
                  <div className="text-xs text-muted-foreground">Uso de Eventos</div>
                  <div className="mt-1 font-mono text-xl font-semibold">
                    {overview.limits.events?.current_count ?? 0} /{" "}
                    {(overview.limits.events?.limit_value ?? 2) < 0
                      ? "Ilimitado"
                      : overview.limits.events?.limit_value}
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-card p-4">
                  <div className="text-xs text-muted-foreground">Uso de Membros</div>
                  <div className="mt-1 font-mono text-xl font-semibold">
                    {overview.limits.members?.current_count ?? 0} /{" "}
                    {(overview.limits.members?.limit_value ?? 3) < 0
                      ? "Ilimitado"
                      : overview.limits.members?.limit_value}
                  </div>
                </div>
              </div>

              {overview.graceStatus.overdueCount > 0 && (
                <div
                  role="alert"
                  className={`rounded-lg border p-4 text-sm ${
                    overview.graceStatus.restricted
                      ? "border-red-500/50 bg-red-500/10 text-red-200"
                      : "border-amber-500/50 bg-amber-500/10 text-amber-200"
                  }`}
                >
                  <strong>
                    {overview.graceStatus.restricted
                      ? "Assinatura com faturas em atraso acima da carência:"
                      : "Fatura em carência:"}
                  </strong>{" "}
                  {overview.graceStatus.overdueCount} fatura(s) pendente(s) totalizando{" "}
                  {formatBrlFromCents(overview.graceStatus.overdueTotalCents)} (atraso máximo de{" "}
                  {overview.graceStatus.oldestOverdueDays} dia(s)).
                </div>
              )}

              <section className="space-y-4">
                <h2 className="font-display text-xl font-semibold">Upgrade / Downgrade de Plano</h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                  {overview.plans.map((plan) => {
                    const isCurrent = overview.subscription?.plan_id === plan.id;
                    return (
                      <div
                        key={plan.id}
                        className="flex flex-col justify-between rounded-lg border border-border bg-card p-4 text-sm"
                      >
                        <div>
                          <div className="font-medium">{plan.name}</div>
                          <div className="mt-1 font-mono text-lg">
                            {plan.is_custom_price || plan.price_cents === null
                              ? "Sob consulta"
                              : formatBrlFromCents(plan.price_cents)}
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">{plan.tagline}</p>
                        </div>
                        <Button
                          size="sm"
                          variant={isCurrent ? "default" : "outline"}
                          disabled={isCurrent || changeMutation.isPending}
                          className="mt-4 w-full"
                          onClick={() =>
                            changeMutation.mutate({
                              data: { organizationId: selectedOrg.id, targetPlanId: plan.id },
                            })
                          }
                        >
                          {isCurrent ? "Plano atual" : "Solicitar alteração"}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-3 rounded-lg border border-border bg-card p-5">
                <h2 className="font-display text-xl font-semibold">
                  Histórico de Cobranças (`billing_records`)
                </h2>
                {overview.billingRecords.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nenhuma cobrança registrada até o momento.
                  </p>
                ) : (
                  <ul className="space-y-2 text-sm">
                    {overview.billingRecords.map((rec) => (
                      <li
                        key={rec.id}
                        className="flex items-center justify-between rounded border border-border p-3"
                      >
                        <div>
                          <div className="font-medium">
                            {rec.plans?.name ?? "Plano"} · Vencimento {rec.due_date}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Provedor: {rec.provider} · Status: {rec.status}
                          </div>
                        </div>
                        <span className="font-mono">{formatBrlFromCents(rec.amount_cents)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )
        )}
      </section>
    </SiteShell>
  );
}
