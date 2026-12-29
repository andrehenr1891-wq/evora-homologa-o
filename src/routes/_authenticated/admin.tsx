import { createFileRoute } from "@tanstack/react-router";
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { SiteShell } from "@/components/brand/site-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatBrlFromCents } from "@/modules/finance/schemas";
import {
  BILLING_INTERVALS,
  SUBSCRIPTION_STATUSES,
  createSubscriptionSchema,
  upsertPlanSchema,
} from "@/modules/plans/schemas";
import { CRM_ACTIVITY_TYPES, SERVICE_REQUEST_STATUSES } from "@/modules/production/schemas";
import {
  addCrmActivity,
  createCrmProposal,
  updateServiceRequestStatus,
} from "@/lib/production.functions";
import {
  CRM_LEAD_STATUSES,
  GATEWAY_ENVIRONMENTS,
  GATEWAY_PROVIDERS,
  PRIVACY_REQUEST_STATUSES,
  createAdminSubscription,
  deleteAdminPlan,
  deleteAdminSubscription,
  deleteAdminUserAccount,
  getAdminAnalyticsAndGateways,
  getAdminDashboardContext,
  listAdminAuditLogs,
  listAdminCrmLeads,
  listAdminOrganizations,
  listAdminPlans,
  listAdminPrivacyRequests,
  listAdminServiceRequests,
  listAdminSubscriptions,
  toggleOrganizationActive,
  updateAdminCrmLeadStatus,
  updateAdminPrivacyRequest,
  updateAdminSubscriptionStatus,
  upsertAdminPlan,
  upsertPaymentGatewayConfig,
} from "@/lib/admin.functions";

const adminContextOptions = () =>
  queryOptions({
    queryKey: ["admin-context"],
    queryFn: () => getAdminDashboardContext(),
    retry: false,
  });

export const Route = createFileRoute("/_authenticated/admin")({
  loader: ({ context }) => context.queryClient.ensureQueryData(adminContextOptions()),
  head: () => ({
    meta: [{ title: "Master Admin — EVORA" }, { name: "robots", content: "noindex" }],
  }),
  component: MasterAdminPage,
});

function MasterAdminPage() {
  const { data: ctx } = useSuspenseQuery(adminContextOptions());
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState("");
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);

  const fetchLeads = useServerFn(listAdminCrmLeads);
  const fetchPrivacy = useServerFn(listAdminPrivacyRequests);
  const fetchOrgs = useServerFn(listAdminOrganizations);
  const fetchAudit = useServerFn(listAdminAuditLogs);
  const fetchPlans = useServerFn(listAdminPlans);
  const fetchSubscriptions = useServerFn(listAdminSubscriptions);
  const updateLead = useServerFn(updateAdminCrmLeadStatus);
  const updatePrivacy = useServerFn(updateAdminPrivacyRequest);
  const upsertPlanFn = useServerFn(upsertAdminPlan);
  const deletePlanFn = useServerFn(deleteAdminPlan);
  const createSubFn = useServerFn(createAdminSubscription);
  const updateSubStatusFn = useServerFn(updateAdminSubscriptionStatus);
  const deleteSubFn = useServerFn(deleteAdminSubscription);
  const deleteUserFn = useServerFn(deleteAdminUserAccount);
  const fetchAnalyticsGateways = useServerFn(getAdminAnalyticsAndGateways);
  const upsertGatewayFn = useServerFn(upsertPaymentGatewayConfig);
  const toggleOrgFn = useServerFn(toggleOrganizationActive);
  const fetchServiceRequests = useServerFn(listAdminServiceRequests);
  const updateReqStatusFn = useServerFn(updateServiceRequestStatus);
  const addActivityFn = useServerFn(addCrmActivity);
  const createProposalFn = useServerFn(createCrmProposal);

  const serviceRequestsQuery = useQuery({
    queryKey: ["admin-service-requests"],
    queryFn: () => fetchServiceRequests(),
    enabled: ctx.isPlatformAdmin && ctx.permissions.canViewLeads,
    retry: false,
  });

  const reqStatusMutation = useMutation({
    mutationFn: updateReqStatusFn,
    onSuccess: async () => {
      setFeedback("Status da solicitação atualizado.");
      await queryClient.invalidateQueries({ queryKey: ["admin-service-requests"] });
    },
  });

  const activityMutation = useMutation({
    mutationFn: addActivityFn,
    onSuccess: () => setFeedback("Atividade registrada no CRM."),
  });

  const proposalMutation = useMutation({
    mutationFn: createProposalFn,
    onSuccess: () => setFeedback("Proposta comercial registrada no CRM."),
  });

  const analyticsQuery = useQuery({
    queryKey: ["admin-analytics-gateways"],
    queryFn: () => fetchAnalyticsGateways(),
    enabled: ctx.isPlatformAdmin,
    retry: false,
  });

  const leadsQuery = useQuery({
    queryKey: ["admin-crm-leads"],
    queryFn: () => fetchLeads(),
    enabled: ctx.isPlatformAdmin && ctx.permissions.canViewLeads,
    retry: false,
  });

  const privacyQuery = useQuery({
    queryKey: ["admin-privacy-requests"],
    queryFn: () => fetchPrivacy(),
    enabled: ctx.isPlatformAdmin && ctx.permissions.canManagePrivacy,
    retry: false,
  });

  const orgsQuery = useQuery({
    queryKey: ["admin-organizations"],
    queryFn: () => fetchOrgs(),
    enabled: ctx.isPlatformAdmin && ctx.permissions.canViewOrganizations,
    retry: false,
  });

  const auditQuery = useQuery({
    queryKey: ["admin-audit-logs"],
    queryFn: () => fetchAudit(),
    enabled: ctx.isPlatformAdmin && ctx.permissions.canViewAudit,
    retry: false,
  });

  const plansQuery = useQuery({
    queryKey: ["admin-plans"],
    queryFn: () => fetchPlans(),
    enabled: ctx.isPlatformAdmin && ctx.permissions.canManageCommercial,
    retry: false,
  });

  const subsQuery = useQuery({
    queryKey: ["admin-subscriptions"],
    queryFn: () => fetchSubscriptions(),
    enabled: ctx.isPlatformAdmin && ctx.permissions.canManageCommercial,
    retry: false,
  });

  const invalidateCommercial = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-plans"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-subscriptions"] }),
      queryClient.invalidateQueries({ queryKey: ["public-plans"] }),
    ]);

  const leadMutation = useMutation({
    mutationFn: updateLead,
    onSuccess: async () => {
      setFeedback("Status do lead atualizado.");
      await queryClient.invalidateQueries({ queryKey: ["admin-crm-leads"] });
    },
    onError: (err) =>
      setFeedback(err instanceof Error ? err.message : "Erro ao atualizar status do lead."),
  });

  const privacyMutation = useMutation({
    mutationFn: updatePrivacy,
    onSuccess: async () => {
      setFeedback("Solicitação LGPD atualizada e registrada na auditoria.");
      await queryClient.invalidateQueries({ queryKey: ["admin-privacy-requests"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-audit-logs"] });
    },
    onError: (err) =>
      setFeedback(err instanceof Error ? err.message : "Erro ao atualizar solicitação LGPD."),
  });

  const planMutation = useMutation({
    mutationFn: upsertPlanFn,
    onSuccess: async () => {
      setEditingPlanId(null);
      setFeedback("Plano salvo. A página pública /planos já reflete a alteração.");
      await invalidateCommercial();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao salvar plano."),
  });

  const deletePlanMutation = useMutation({
    mutationFn: deletePlanFn,
    onSuccess: async () => {
      setFeedback("Plano excluído.");
      await invalidateCommercial();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao excluir plano."),
  });

  const createSubMutation = useMutation({
    mutationFn: createSubFn,
    onSuccess: async () => {
      setFeedback("Assinante criado.");
      await invalidateCommercial();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao criar assinante."),
  });

  const updateSubMutation = useMutation({
    mutationFn: updateSubStatusFn,
    onSuccess: async () => {
      setFeedback("Status do assinante atualizado.");
      await invalidateCommercial();
    },
  });

  const deleteSubMutation = useMutation({
    mutationFn: deleteSubFn,
    onSuccess: async () => {
      setFeedback("Assinante excluído.");
      await invalidateCommercial();
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: deleteUserFn,
    onSuccess: async () => {
      setFeedback("Login excluído com sucesso.");
      await queryClient.invalidateQueries({ queryKey: ["admin-analytics-gateways"] });
      await invalidateCommercial();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao excluir login."),
  });

  const gatewayMutation = useMutation({
    mutationFn: upsertGatewayFn,
    onSuccess: async () => {
      setFeedback("Configuração de gateway salva.");
      await queryClient.invalidateQueries({ queryKey: ["admin-analytics-gateways"] });
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao salvar gateway."),
  });

  const toggleOrgMutation = useMutation({
    mutationFn: toggleOrgFn,
    onSuccess: async () => {
      setFeedback("Status da organização atualizado.");
      await queryClient.invalidateQueries({ queryKey: ["admin-organizations"] });
    },
  });

  if (!ctx.isPlatformAdmin) {
    return (
      <SiteShell>
        <section className="section-wrap">
          <div className="eyebrow">MASTER ADMIN · ACESSO RESTRITO</div>
          <h1 className="mt-4 font-display text-3xl font-semibold">Acesso não autorizado</h1>
          <p className="mt-3 text-muted-foreground">
            Esta área é exclusiva para administradores globais da plataforma EVORA com papel
            atribuído em `platform_admins`.
          </p>
        </section>
      </SiteShell>
    );
  }

  const editingPlan = plansQuery.data?.find((p) => p.id === editingPlanId);

  function handleSavePlan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const isCustomPrice = fd.get("isCustomPrice") === "on";
    const rawPrice = String(fd.get("priceBrl") ?? "").trim();
    const rawFeatures = String(fd.get("features") ?? "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const candidate: Record<string, unknown> = {
      code: String(fd.get("code") ?? "").trim(),
      name: String(fd.get("name") ?? "").trim(),
      tagline: String(fd.get("tagline") ?? "").trim(),
      description: String(fd.get("description") ?? "").trim(),
      priceCents: isCustomPrice ? null : Math.round(Number(rawPrice || 0) * 100),
      billingInterval: String(fd.get("billingInterval") ?? "monthly"),
      isCustomPrice,
      highlighted: fd.get("highlighted") === "on",
      sortOrder: Number(fd.get("sortOrder") ?? 10),
      active: fd.get("active") === "on",
      features: rawFeatures,
    };
    if (editingPlanId) candidate["id"] = editingPlanId;

    const parsed = upsertPlanSchema.safeParse(candidate);
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Dados do plano inválidos.");
      return;
    }
    planMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  function handleCreateSubscription(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const parsed = createSubscriptionSchema.safeParse({
      organizationId: String(fd.get("organizationId") ?? ""),
      planId: String(fd.get("planId") ?? ""),
      status: String(fd.get("status") ?? "active"),
      notes: String(fd.get("notes") ?? "").trim() || undefined,
    });
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Dados do assinante inválidos.");
      return;
    }
    createSubMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  return (
    <SiteShell>
      <section className="section-wrap space-y-10">
        <div>
          <div className="eyebrow">MASTER ADMIN · PLATAFORMA EVORA</div>
          <h1 className="mt-4 font-display text-3xl font-semibold">Painel administrativo global</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Operações protegidas por RLS e `has_platform_permission` no banco de homologação.
          </p>
          {feedback && (
            <p role="status" className="mt-4 text-sm font-medium">
              {feedback}
            </p>
          )}
        </div>

        {analyticsQuery.data && (
          <section className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-border bg-card p-4">
                <div className="text-xs text-muted-foreground">Assinaturas ativas</div>
                <div className="mt-1 font-mono text-2xl font-semibold">
                  {analyticsQuery.data.analytics.activeSubscriptions}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <div className="text-xs text-muted-foreground">MRR estimado (planos fixos)</div>
                <div className="mt-1 font-mono text-2xl font-semibold">
                  {formatBrlFromCents(analyticsQuery.data.analytics.mrrCents)}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <div className="text-xs text-muted-foreground">GMV liquidado</div>
                <div className="mt-1 font-mono text-2xl font-semibold">
                  {formatBrlFromCents(analyticsQuery.data.analytics.totalGmvCents)}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <div className="text-xs text-muted-foreground">Receita EVORA (taxas)</div>
                <div className="mt-1 font-mono text-2xl font-semibold">
                  {formatBrlFromCents(analyticsQuery.data.analytics.totalEvoraFeeCents)}
                </div>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-lg border border-border bg-card p-4">
                <h2 className="mb-3 font-display text-base font-semibold">
                  Assinantes por Plano (Real)
                </h2>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analyticsQuery.data.analytics.subscriptionsByPlan}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#06B6D4" name="Assinaturas" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-lg border border-border bg-card p-4">
                <h2 className="mb-3 font-display text-base font-semibold">
                  Funil CRM & Eventos na Plataforma
                </h2>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analyticsQuery.data.analytics.eventsByStatus}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#2563EB" name="Eventos" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </section>
        )}

        {ctx.permissions.canManageSettings && analyticsQuery.data && (
          <section className="space-y-4 rounded-lg border border-border bg-card p-5">
            <h2 className="font-display text-xl font-semibold">
              Gateway de Pagamentos (`payment_gateway_configs`)
            </h2>
            <p className="text-xs text-muted-foreground">
              Chaves privadas ficam exclusivamente nas variáveis de ambiente do servidor (nunca no
              navegador). Aqui você define provedor ativo, ambiente, taxa padrão e split.
            </p>
            <div className="grid gap-4 md:grid-cols-3">
              {analyticsQuery.data.gateways.map((gw) => (
                <form
                  key={gw.id}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const fd = new FormData(e.currentTarget);
                    gatewayMutation.mutate({
                      data: {
                        provider: gw.provider as (typeof GATEWAY_PROVIDERS)[number],
                        environment: String(
                          fd.get("environment") ?? gw.environment,
                        ) as (typeof GATEWAY_ENVIRONMENTS)[number],
                        active: fd.get("active") === "on",
                        defaultFeeBps: Number(fd.get("defaultFeeBps") ?? gw.default_fee_bps),
                        splitEnabled: fd.get("splitEnabled") === "on",
                        webhookEndpoint:
                          String(fd.get("webhookEndpoint") ?? "").trim() || undefined,
                      },
                    });
                  }}
                  className="space-y-2 rounded border border-border p-3 text-xs"
                >
                  <div className="flex items-center justify-between font-medium">
                    <span className="uppercase">{gw.provider}</span>
                    <span
                      className={
                        gw.serverCredentialConfigured ? "text-emerald-400" : "text-amber-400"
                      }
                    >
                      {gw.serverCredentialConfigured
                        ? "Credencial configurada"
                        : "Pendente de credencial"}
                    </span>
                  </div>
                  <select
                    name="environment"
                    defaultValue={gw.environment}
                    className="h-8 w-full rounded border border-input bg-background px-2"
                  >
                    {GATEWAY_ENVIRONMENTS.map((env) => (
                      <option key={env} value={env}>
                        {env}
                      </option>
                    ))}
                  </select>
                  <Input
                    name="defaultFeeBps"
                    type="number"
                    defaultValue={gw.default_fee_bps}
                    placeholder="Taxa (bps)"
                    className="h-8 text-xs"
                  />
                  <Input
                    name="webhookEndpoint"
                    defaultValue={gw.webhook_endpoint ?? ""}
                    placeholder="URL de webhook (opcional)"
                    className="h-8 text-xs"
                  />
                  <div className="flex gap-3">
                    <label className="flex items-center gap-1">
                      <input type="checkbox" name="active" defaultChecked={gw.active} /> Ativo
                    </label>
                    <label className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        name="splitEnabled"
                        defaultChecked={gw.split_enabled}
                      />{" "}
                      Split
                    </label>
                  </div>
                  <Button type="submit" size="sm" variant="outline" className="w-full">
                    Salvar {gw.provider}
                  </Button>
                </form>
              ))}
            </div>
          </section>
        )}

        {ctx.permissions.canManageCommercial && (
          <section className="grid gap-8 lg:grid-cols-2">
            <div className="space-y-4 rounded-lg border border-border bg-card p-5">
              <h2 className="font-display text-xl font-semibold">Planos (`plans` → `/planos`)</h2>
              <ul className="space-y-2 text-sm">
                {plansQuery.data?.map((plan) => (
                  <li
                    key={plan.id}
                    className="flex items-center justify-between gap-2 rounded border border-border p-3"
                  >
                    <div>
                      <div className="font-medium">
                        {plan.name} ({plan.code}) · {plan.active ? "Ativo" : "Inativo"}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {plan.is_custom_price || plan.price_cents === null
                          ? "Sob consulta"
                          : formatBrlFromCents(plan.price_cents)}{" "}
                        · {plan.tagline}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => setEditingPlanId(plan.id)}>
                        Editar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => deletePlanMutation.mutate({ data: { id: plan.id } })}
                      >
                        Excluir
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>

              <form
                key={editingPlanId ?? "new"}
                onSubmit={handleSavePlan}
                className="space-y-2 border-t border-border pt-4"
              >
                <h3 className="text-sm font-medium">
                  {editingPlan ? `Editar plano: ${editingPlan.name}` : "Criar novo plano"}
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    name="code"
                    defaultValue={editingPlan?.code ?? ""}
                    placeholder="Código (ex: pro) *"
                    required
                  />
                  <Input
                    name="name"
                    defaultValue={editingPlan?.name ?? ""}
                    placeholder="Nome *"
                    required
                  />
                </div>
                <Input
                  name="tagline"
                  defaultValue={editingPlan?.tagline ?? ""}
                  placeholder="Subtítulo / posicionamento"
                />
                <div className="grid grid-cols-3 gap-2">
                  <Input
                    name="priceBrl"
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={
                      editingPlan?.price_cents !== null && editingPlan?.price_cents !== undefined
                        ? (editingPlan.price_cents / 100).toFixed(2)
                        : "0"
                    }
                    placeholder="Preço R$"
                  />
                  <select
                    name="billingInterval"
                    defaultValue={editingPlan?.billing_interval ?? "monthly"}
                    className="h-10 rounded-md border border-input bg-background px-2 text-sm"
                  >
                    {BILLING_INTERVALS.map((bi) => (
                      <option key={bi} value={bi}>
                        {bi}
                      </option>
                    ))}
                  </select>
                  <Input
                    name="sortOrder"
                    type="number"
                    defaultValue={editingPlan?.sort_order ?? 50}
                    placeholder="Ordem"
                  />
                </div>
                <textarea
                  name="description"
                  rows={2}
                  defaultValue={editingPlan?.description ?? ""}
                  placeholder="Descrição do plano"
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
                <textarea
                  name="features"
                  rows={3}
                  defaultValue={
                    Array.isArray(editingPlan?.features) ? editingPlan.features.join("\n") : ""
                  }
                  placeholder="Recursos (um por linha)"
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
                <div className="flex flex-wrap gap-4 text-xs">
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      name="isCustomPrice"
                      defaultChecked={editingPlan?.is_custom_price ?? false}
                    />
                    Sob consulta
                  </label>
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      name="highlighted"
                      defaultChecked={editingPlan?.highlighted ?? false}
                    />
                    Destaque
                  </label>
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      name="active"
                      defaultChecked={editingPlan?.active ?? true}
                    />
                    Ativo (visível em /planos)
                  </label>
                </div>
                <div className="flex gap-2">
                  <Button type="submit" size="sm">
                    {editingPlan ? "Salvar alterações" : "Criar plano"}
                  </Button>
                  {editingPlan && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingPlanId(null)}
                    >
                      Cancelar edição
                    </Button>
                  )}
                </div>
              </form>
            </div>

            <div className="space-y-4 rounded-lg border border-border bg-card p-5">
              <h2 className="font-display text-xl font-semibold">Assinantes (`subscriptions`)</h2>
              <form onSubmit={handleCreateSubscription} className="space-y-2">
                <select
                  name="organizationId"
                  required
                  className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                >
                  <option value="">Organização assinante *</option>
                  {orgsQuery.data?.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    name="planId"
                    required
                    className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                  >
                    <option value="">Plano *</option>
                    {plansQuery.data?.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <select
                    name="status"
                    defaultValue="active"
                    className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                  >
                    {SUBSCRIPTION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <Input name="notes" placeholder="Observações (opcional)" />
                <Button type="submit" size="sm">
                  Criar assinante
                </Button>
              </form>

              <ul className="space-y-2 border-t border-border pt-4 text-sm">
                {subsQuery.data?.map((sub) => (
                  <li
                    key={sub.id}
                    className="flex items-center justify-between gap-2 rounded border border-border p-3"
                  >
                    <div>
                      <div className="font-medium">
                        {sub.organizations?.name ?? "Organização"} · {sub.plans?.name ?? "Plano"}
                      </div>
                      <div className="text-xs text-muted-foreground">{sub.notes ?? sub.id}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={sub.status}
                        onChange={(e) =>
                          updateSubMutation.mutate({
                            data: {
                              id: sub.id,
                              status: e.target.value as (typeof SUBSCRIPTION_STATUSES)[number],
                            },
                          })
                        }
                        className="h-8 rounded border border-input bg-background px-2 text-xs"
                      >
                        {SUBSCRIPTION_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => deleteSubMutation.mutate({ data: { id: sub.id } })}
                      >
                        Excluir
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {ctx.permissions.canViewLeads && (
          <section className="space-y-4 border-t border-border pt-8">
            <h2 className="font-display text-xl font-semibold">Leads CRM (`crm_leads`)</h2>
            {leadsQuery.isLoading ? (
              <p className="text-sm text-muted-foreground">Carregando leads…</p>
            ) : (leadsQuery.data?.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum lead registrado.</p>
            ) : (
              <div className="space-y-3">
                {leadsQuery.data?.map((lead) => (
                  <div
                    key={lead.id}
                    className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1 text-sm">
                      <div className="font-medium">
                        {lead.name} · <span className="text-muted-foreground">{lead.email}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {lead.company ?? "Sem empresa"} ·{" "}
                        {lead.event_type ?? "Evento não informado"}
                      </div>
                      <p className="text-xs text-muted-foreground">{lead.need}</p>
                    </div>
                    {ctx.permissions.canManageLeads ? (
                      <div className="space-y-2">
                        <select
                          aria-label={`Status do lead ${lead.name}`}
                          value={lead.status}
                          disabled={leadMutation.isPending}
                          onChange={(e) =>
                            leadMutation.mutate({
                              data: {
                                id: lead.id,
                                status: e.target.value as (typeof CRM_LEAD_STATUSES)[number],
                              },
                            })
                          }
                          className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                        >
                          {CRM_LEAD_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const fd = new FormData(e.currentTarget);
                            activityMutation.mutate({
                              data: {
                                leadId: lead.id,
                                activityType: String(
                                  fd.get("activityType") ?? "note",
                                ) as (typeof CRM_ACTIVITY_TYPES)[number],
                                summary: String(fd.get("summary") ?? "").trim(),
                              },
                            });
                            e.currentTarget.reset();
                          }}
                          className="flex gap-1"
                        >
                          <select
                            name="activityType"
                            className="h-8 rounded border border-input bg-background px-1 text-xs"
                          >
                            {CRM_ACTIVITY_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                          <Input
                            name="summary"
                            placeholder="Registrar atividade…"
                            className="h-8 text-xs"
                            required
                          />
                          <Button type="submit" size="sm" variant="outline" className="h-8 text-xs">
                            +
                          </Button>
                        </form>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const fd = new FormData(e.currentTarget);
                            proposalMutation.mutate({
                              data: {
                                leadId: lead.id,
                                title: String(fd.get("title") ?? "").trim(),
                                amountCents: Math.round(Number(fd.get("amountBrl") ?? 0) * 100),
                              },
                            });
                            e.currentTarget.reset();
                          }}
                          className="flex gap-1"
                        >
                          <Input
                            name="title"
                            placeholder="Título proposta…"
                            className="h-8 text-xs"
                            required
                          />
                          <Input
                            name="amountBrl"
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="R$"
                            className="h-8 w-24 text-xs"
                            required
                          />
                          <Button type="submit" size="sm" variant="outline" className="h-8 text-xs">
                            Proposta
                          </Button>
                        </form>
                      </div>
                    ) : (
                      <span className="text-xs font-mono">{lead.status}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {ctx.permissions.canViewLeads && (
          <section className="space-y-4 border-t border-border pt-8">
            <h2 className="font-display text-xl font-semibold">
              Solicitações EVORA Production (`service_requests`)
            </h2>
            {(serviceRequestsQuery.data?.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma solicitação registrada.</p>
            ) : (
              <div className="space-y-3">
                {serviceRequestsQuery.data?.map((req) => (
                  <div
                    key={req.id}
                    className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1 text-sm">
                      <div className="font-medium">
                        {req.title} · {req.organizations?.name ?? "Organização"}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {req.service_catalog?.name ?? "Serviço personalizado"}
                      </div>
                      <p className="text-xs text-muted-foreground">{req.brief}</p>
                    </div>
                    {ctx.permissions.canManageLeads && (
                      <select
                        value={req.status}
                        onChange={(e) =>
                          reqStatusMutation.mutate({
                            data: {
                              id: req.id,
                              status: e.target.value as (typeof SERVICE_REQUEST_STATUSES)[number],
                            },
                          })
                        }
                        className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                      >
                        {SERVICE_REQUEST_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {ctx.permissions.canManagePrivacy && (
          <section className="space-y-4 border-t border-border pt-8">
            <h2 className="font-display text-xl font-semibold">
              Solicitações LGPD (`privacy_requests`)
            </h2>
            {privacyQuery.isLoading ? (
              <p className="text-sm text-muted-foreground">Carregando solicitações…</p>
            ) : (privacyQuery.data?.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma solicitação LGPD registrada.</p>
            ) : (
              <div className="space-y-3">
                {privacyQuery.data?.map((req) => (
                  <div
                    key={req.id}
                    className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1 text-sm">
                      <div className="font-medium">
                        Tipo: {req.request_type} · Status: {req.status}
                      </div>
                      <div className="font-mono text-xs text-muted-foreground">
                        Titular: {req.user_id}
                      </div>
                      {req.notes && <p className="text-xs text-muted-foreground">{req.notes}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      {PRIVACY_REQUEST_STATUSES.map((statusOption) => (
                        <Button
                          key={statusOption}
                          type="button"
                          size="sm"
                          variant={req.status === statusOption ? "default" : "outline"}
                          disabled={privacyMutation.isPending || req.status === statusOption}
                          onClick={() =>
                            privacyMutation.mutate({
                              data: { id: req.id, status: statusOption },
                            })
                          }
                        >
                          {statusOption}
                        </Button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {ctx.permissions.canViewOrganizations && (
          <section className="space-y-4 border-t border-border pt-8">
            <h2 className="font-display text-xl font-semibold">Organizações</h2>
            {orgsQuery.isLoading ? (
              <p className="text-sm text-muted-foreground">Carregando organizações…</p>
            ) : (orgsQuery.data?.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma organização cadastrada.</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {orgsQuery.data?.map((org) => (
                  <li
                    key={org.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card p-4 text-sm"
                  >
                    <div>
                      <div className="font-medium">
                        {org.name} · {org.active ? "Ativa" : "Suspensa"}
                      </div>
                      <div className="mt-1 font-mono text-xs text-muted-foreground">{org.id}</div>
                    </div>
                    {ctx.permissions.canManageOrganizations && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          toggleOrgMutation.mutate({ data: { id: org.id, active: !org.active } })
                        }
                      >
                        {org.active ? "Suspender" : "Reativar"}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {ctx.isPlatformAdmin && (
          <section className="space-y-4 border-t border-border pt-8">
            <h2 className="font-display text-xl font-semibold">
              Logins &amp; Usuários da Plataforma ({analyticsQuery.data?.users.length ?? 0})
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {analyticsQuery.data?.users.map((usr) => (
                <li
                  key={usr.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card p-4 text-sm"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">
                      {usr.display_name || "Usuário sem nome"}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">
                      {usr.company_name || "Participante / Sem empresa"}
                    </div>
                    <div className="mt-1 truncate font-mono text-[11px] text-muted-foreground">
                      {usr.id}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={deleteUserMutation.isPending}
                    onClick={() => deleteUserMutation.mutate({ data: { userId: usr.id } })}
                  >
                    Excluir Login
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {ctx.permissions.canViewAudit && (
          <section className="space-y-4 border-t border-border pt-8">
            <h2 className="font-display text-xl font-semibold">Auditoria (`audit_logs`)</h2>
            {auditQuery.isLoading ? (
              <p className="text-sm text-muted-foreground">Carregando logs…</p>
            ) : (auditQuery.data?.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum registro de auditoria.</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {auditQuery.data?.map((log) => (
                  <li key={log.id} className="rounded-md border border-border p-3 font-mono">
                    {log.occurred_at} · {log.action} · ator {log.actor_id}
                    {log.target_type ? ` · ${log.target_type}:${log.target_id ?? "-"}` : ""}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </section>
    </SiteShell>
  );
}
