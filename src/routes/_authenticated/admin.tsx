import { createFileRoute } from "@tanstack/react-router";
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { SiteShell } from "@/components/brand/site-shell";
import { Button } from "@/components/ui/button";
import {
  CRM_LEAD_STATUSES,
  PRIVACY_REQUEST_STATUSES,
  getAdminDashboardContext,
  listAdminAuditLogs,
  listAdminCrmLeads,
  listAdminOrganizations,
  listAdminPrivacyRequests,
  updateAdminCrmLeadStatus,
  updateAdminPrivacyRequest,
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

  const fetchLeads = useServerFn(listAdminCrmLeads);
  const fetchPrivacy = useServerFn(listAdminPrivacyRequests);
  const fetchOrgs = useServerFn(listAdminOrganizations);
  const fetchAudit = useServerFn(listAdminAuditLogs);
  const updateLead = useServerFn(updateAdminCrmLeadStatus);
  const updatePrivacy = useServerFn(updateAdminPrivacyRequest);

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

        {ctx.permissions.canViewLeads && (
          <section className="space-y-4">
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
                        className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                      >
                        {CRM_LEAD_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-xs font-mono">{lead.status}</span>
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
                  <li key={org.id} className="rounded-lg border border-border bg-card p-4 text-sm">
                    <div className="font-medium">{org.name}</div>
                    <div className="mt-1 font-mono text-xs text-muted-foreground">{org.id}</div>
                  </li>
                ))}
              </ul>
            )}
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
