import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  queryOptions,
  useQuery,
  useSuspenseQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { z } from "zod";
import { SiteShell } from "@/components/brand/site-shell";
import { OrgNav } from "@/components/layout/org-nav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getOrganization360Overview } from "@/lib/analytics.functions";
import { formatBrlFromCents } from "@/modules/finance/schemas";
import {
  listOrganizations,
  createOrganization,
  renameOrganization,
} from "@/lib/organizations.functions";
import {
  acceptOrganizationInvitation,
  createOrganizationInvitation,
  createOwnPrivacyRequest,
  listOrganizationInvitations,
  listOrganizationMembers,
  listOwnPrivacyRequests,
  revokeOrganizationInvitation,
} from "@/lib/members.functions";
import {
  acceptInvitationSchema,
  createInvitationSchema,
  privacyRequestSchema,
} from "@/modules/identity/rbac";
import { createOrganizationSchema } from "@/modules/identity/schemas";

const DELEGABLE_ROLE_OPTIONS = [
  { code: "organization_administrator", label: "Administrador da Organização" },
  { code: "event_manager", label: "Gestor de Eventos" },
  { code: "event_coordinator", label: "Coordenador de Eventos" },
  { code: "registration_operator", label: "Operador de Credenciamento" },
  { code: "financial_operator", label: "Operador Financeiro" },
  { code: "marketing_operator", label: "Operador de Marketing" },
  { code: "support_operator", label: "Operador de Suporte" },
  { code: "service_provider", label: "Prestador de Serviços" },
  { code: "collaborator", label: "Colaborador" },
  { code: "viewer", label: "Visualizador" },
] as const;

const PRIVACY_TYPE_OPTIONS = [
  { value: "access", label: "Acesso aos dados" },
  { value: "correction", label: "Correção de dados" },
  { value: "export", label: "Exportação / Portabilidade" },
  { value: "deletion", label: "Eliminação / Anonimização" },
] as const;
const options = () =>
  queryOptions({ queryKey: ["organizations"], queryFn: () => listOrganizations(), retry: false });
export const Route = createFileRoute("/_authenticated/organizacoes")({
  validateSearch: z.object({ org: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(options()),
  errorComponent: () => (
    <SiteShell>
      <section className="section-wrap">
        <h1>Não foi possível abrir as organizações.</h1>
        <p>
          Confira sua sessão e tente recarregar a página. Nenhuma organização foi criada por esta
          consulta.
        </p>
      </section>
    </SiteShell>
  ),
  notFoundComponent: () => <p>Organização não encontrada.</p>,
  head: () => ({
    meta: [
      { title: "Organizações — EVORA" },
      { name: "description", content: "Selecione e gerencie suas organizações." },
      { property: "og:title", content: "Organizações — EVORA" },
      { property: "og:description", content: "Organizações da sua conta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Organizations,
});
function Organizations() {
  const { data } = useSuspenseQuery(options());
  const { org } = Route.useSearch();
  const navigate = useNavigate({ from: "/organizacoes" });
  const query = useQueryClient();
  const create = useServerFn(createOrganization);
  const rename = useServerFn(renameOrganization);
  const fetchMembers = useServerFn(listOrganizationMembers);
  const fetchInvitations = useServerFn(listOrganizationInvitations);
  const createInvite = useServerFn(createOrganizationInvitation);
  const revokeInvite = useServerFn(revokeOrganizationInvitation);
  const acceptInvite = useServerFn(acceptOrganizationInvitation);
  const fetchPrivacyRequests = useServerFn(listOwnPrivacyRequests);
  const createPrivacyRequest = useServerFn(createOwnPrivacyRequest);
  const fetch360Overview = useServerFn(getOrganization360Overview);

  const [message, setMessage] = useState("");
  const [generatedToken, setGeneratedToken] = useState<string | null>(null);
  const [inviteRole, setInviteRole] =
    useState<(typeof DELEGABLE_ROLE_OPTIONS)[number]["code"]>("collaborator");
  const [privacyType, setPrivacyType] =
    useState<(typeof PRIVACY_TYPE_OPTIONS)[number]["value"]>("access");

  const selected =
    data.find((item) => item.id === org) ?? (data.length === 1 ? data[0] : undefined);

  const membersQuery = useQuery({
    queryKey: ["org-members", selected?.id],
    queryFn: () => fetchMembers({ data: { organizationId: selected!.id } }),
    enabled: Boolean(selected?.id),
    retry: false,
  });

  const invitationsQuery = useQuery({
    queryKey: ["org-invitations", selected?.id],
    queryFn: () => fetchInvitations({ data: { organizationId: selected!.id } }),
    enabled: Boolean(selected?.id && selected?.canManage),
    retry: false,
  });

  const privacyQuery = useQuery({
    queryKey: ["own-privacy-requests"],
    queryFn: () => fetchPrivacyRequests(),
    retry: false,
  });

  const overview360Query = useQuery({
    queryKey: ["org-360", selected?.id],
    queryFn: () => fetch360Overview({ data: { organizationId: selected!.id } }),
    enabled: Boolean(selected?.id),
    retry: false,
  });
  const creation = useMutation({
    mutationFn: create,
    onSuccess: async (result) => {
      await query.invalidateQueries({ queryKey: ["organizations"] });
      await navigate({ search: { org: result.id } });
      setMessage("Organização criada.");
    },
    onError: () => setMessage("Não foi possível criar a organização. Tente novamente."),
  });
  const editing = useMutation({
    mutationFn: rename,
    onSuccess: async () => {
      await query.invalidateQueries({ queryKey: ["organizations"] });
      setMessage("Nome atualizado.");
    },
    onError: () => setMessage("Não foi possível alterar o nome. Confira sua permissão."),
  });
  const inviting = useMutation({
    mutationFn: createInvite,
    onSuccess: async (res) => {
      setGeneratedToken(res.token);
      setMessage("Convite criado. Copie o token gerado abaixo para compartilhar com o convidado.");
      await query.invalidateQueries({ queryKey: ["org-invitations", selected?.id] });
    },
    onError: (err) =>
      setMessage(err instanceof Error ? err.message : "Não foi possível criar o convite."),
  });
  const revoking = useMutation({
    mutationFn: revokeInvite,
    onSuccess: async () => {
      setMessage("Convite revogado.");
      await query.invalidateQueries({ queryKey: ["org-invitations", selected?.id] });
    },
    onError: (err) =>
      setMessage(err instanceof Error ? err.message : "Não foi possível revogar o convite."),
  });
  const accepting = useMutation({
    mutationFn: acceptInvite,
    onSuccess: async (res) => {
      setMessage("Convite aceito com sucesso.");
      await query.invalidateQueries({ queryKey: ["organizations"] });
      await navigate({ search: { org: res.organizationId } });
    },
    onError: (err) =>
      setMessage(err instanceof Error ? err.message : "Não foi possível aceitar o convite."),
  });
  const requestingPrivacy = useMutation({
    mutationFn: createPrivacyRequest,
    onSuccess: async () => {
      setMessage("Solicitação LGPD registrada.");
      await query.invalidateQueries({ queryKey: ["own-privacy-requests"] });
    },
    onError: (err) =>
      setMessage(
        err instanceof Error ? err.message : "Não foi possível registrar a solicitação LGPD.",
      ),
  });

  function submit(e: FormEvent<HTMLFormElement>, edit = false) {
    e.preventDefault();
    const result = createOrganizationSchema.safeParse({
      name: String(new FormData(e.currentTarget).get("name")),
    });
    if (!result.success) {
      setMessage(result.error.issues[0]?.message ?? "Nome inválido.");
      return;
    }
    if (edit && selected) editing.mutate({ data: { id: selected.id, name: result.data.name } });
    else creation.mutate({ data: result.data });
  }

  function handleInviteSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const parsed = createInvitationSchema.safeParse({
      organizationId: selected.id,
      email: String(fd.get("email") ?? "").trim(),
      roles: [inviteRole],
      expiresInDays: 7,
    });
    if (!parsed.success) {
      setMessage(parsed.error.issues[0]?.message ?? "Dados do convite inválidos.");
      return;
    }
    inviting.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  function handleAcceptSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const parsed = acceptInvitationSchema.safeParse({
      token: String(fd.get("token") ?? "").trim(),
    });
    if (!parsed.success) {
      setMessage(parsed.error.issues[0]?.message ?? "Token de convite inválido.");
      return;
    }
    accepting.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  function handlePrivacySubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const rawNotes = String(fd.get("notes") ?? "").trim();
    const candidate: Record<string, unknown> = { requestType: privacyType };
    if (rawNotes) candidate["notes"] = rawNotes;
    const parsed = privacyRequestSchema.safeParse(candidate);
    if (!parsed.success) {
      setMessage(parsed.error.issues[0]?.message ?? "Dados da solicitação inválidos.");
      return;
    }
    requestingPrivacy.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }
  return (
    <SiteShell>
      <section className="section-wrap">
        <div className="eyebrow">SUA CONTA · ORGANIZAÇÕES</div>
        <h1 className="mt-5 text-3xl font-display font-semibold">
          {selected ? selected.name : "Minhas organizações"}
        </h1>
        <aside className="notice">
          Conectado ao projeto Supabase EVORA Homologação. Alterações de organização, convites e
          solicitações LGPD são persistidas com RLS e funções transacionais.
        </aside>
        <div className="mt-4">
          <OrgNav
            organizationId={selected?.id}
            organizationName={selected?.name}
            planName={overview360Query.data?.subscription?.planName}
            active="organizacoes"
          />
        </div>
        {overview360Query.data && (
          <section className="mt-6 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-border bg-card p-4">
                <div className="text-xs text-muted-foreground">Eventos da organização</div>
                <div className="mt-1 font-mono text-2xl font-semibold">
                  {overview360Query.data.health.totalEvents}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <div className="text-xs text-muted-foreground">Tarefas atrasadas</div>
                <div className="mt-1 font-mono text-2xl font-semibold">
                  {overview360Query.data.health.overdueTasks}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <div className="text-xs text-muted-foreground">
                  Entregas de patrocínio pendentes
                </div>
                <div className="mt-1 font-mono text-2xl font-semibold">
                  {overview360Query.data.health.pendingDeliverables}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <div className="text-xs text-muted-foreground">Fornecedores em andamento</div>
                <div className="mt-1 font-mono text-2xl font-semibold">
                  {overview360Query.data.health.activeEngagements}
                </div>
              </div>
            </div>

            {overview360Query.data.breakEvenByEvent.length > 0 && (
              <div className="rounded-lg border border-border bg-card p-4">
                <h2 className="mb-3 font-display text-lg font-semibold">
                  Calculadora de Ponto de Equilíbrio (Break-even por Evento)
                </h2>
                <div className="grid gap-3 md:grid-cols-2">
                  {overview360Query.data.breakEvenByEvent.map((be) => (
                    <div key={be.eventId} className="rounded border border-border p-3 text-xs">
                      <div className="font-medium text-sm">{be.eventTitle}</div>
                      <div className="mt-1 text-muted-foreground">
                        Orçamento previsto: {formatBrlFromCents(be.plannedBudgetCents)} · Ticket
                        médio: {formatBrlFromCents(be.avgTicketCents)}
                      </div>
                      <div className="mt-1 font-mono">
                        Vendidos: {be.soldTickets} / Meta Break-even: {be.breakEvenTickets} (
                        {be.coveragePercent}% coberto · faltam {be.remainingTicketsToBreakEven})
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-lg border border-border bg-card p-4">
                <h2 className="mb-3 font-display text-base font-semibold">
                  Orçamento Previsto × Realizado por Categoria (R$)
                </h2>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview360Query.data.budgetChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="plannedBrl" fill="#2563EB" name="Previsto (R$)" />
                      <Bar dataKey="actualBrl" fill="#06B6D4" name="Realizado (R$)" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-lg border border-border bg-card p-4">
                <h2 className="mb-3 font-display text-base font-semibold">
                  Fluxo de Caixa por Data (R$)
                </h2>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview360Query.data.cashflowChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="inflowBrl" fill="#16A34A" name="Entradas (R$)" />
                      <Bar dataKey="outflowBrl" fill="#DC2626" name="Saídas (R$)" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </section>
        )}
        {org && !data.some((item) => item.id === org) && (
          <p role="alert" className="mt-4">
            Organização indisponível para esta conta.
          </p>
        )}
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <section>
            <h2 className="mb-4 text-xl">Selecionar organização</h2>
            {data.length === 0 ? (
              <p className="text-muted-foreground">Você ainda não participa de uma organização.</p>
            ) : (
              <ul className="space-y-3">
                {data.map((item) => (
                  <li key={item.id}>
                    <Button
                      variant={selected?.id === item.id ? "default" : "outline"}
                      onClick={() => navigate({ search: { org: item.id } })}
                      className="w-full justify-start whitespace-normal text-left"
                    >
                      {item.name}
                      {selected?.id === item.id ? " · Ativa" : ""}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <form
              onSubmit={handleAcceptSubmit}
              className="mt-6 space-y-3 border-t border-border pt-6"
            >
              <h3 className="text-base font-medium">Aceitar convite por token</h3>
              <div>
                <Label htmlFor="accept-token">Token do convite</Label>
                <Input
                  id="accept-token"
                  name="token"
                  placeholder="Cole o token recebido"
                  minLength={16}
                  required
                />
              </div>
              <Button type="submit" variant="outline" size="sm" disabled={accepting.isPending}>
                {accepting.isPending ? "Validando…" : "Aceitar convite"}
              </Button>
            </form>
          </section>
          <section>
            <h2 className="mb-4 text-xl">Criar organização</h2>
            <form onSubmit={(e) => submit(e)} className="space-y-4">
              <Label htmlFor="new-name">Nome da organização</Label>
              <Input id="new-name" name="name" minLength={2} maxLength={120} required />
              <Button disabled={creation.isPending || editing.isPending}>
                {creation.isPending ? "Criando…" : "Criar organização"}
              </Button>
            </form>
            {selected?.canManage && (
              <form key={selected.id} onSubmit={(e) => submit(e, true)} className="mt-8 space-y-4">
                <h2 className="text-xl">Editar organização ativa</h2>
                <Label htmlFor="edit-name">Novo nome</Label>
                <Input
                  id="edit-name"
                  name="name"
                  defaultValue={selected.name}
                  minLength={2}
                  maxLength={120}
                  required
                />
                <Button disabled={editing.isPending || creation.isPending}>
                  {editing.isPending ? "Salvando…" : "Salvar nome"}
                </Button>
              </form>
            )}
          </section>
        </div>
        {message && (
          <p role="status" className="mt-6 text-sm font-medium">
            {message}
          </p>
        )}

        {selected && (
          <div className="mt-10 grid gap-8 border-t border-border pt-8 md:grid-cols-2">
            <section>
              <h2 className="mb-4 text-xl">Membros da organização</h2>
              {membersQuery.isLoading ? (
                <p className="text-sm text-muted-foreground">Carregando membros…</p>
              ) : membersQuery.isError ? (
                <p className="text-sm text-destructive">Não foi possível listar os membros.</p>
              ) : (membersQuery.data?.length ?? 0) === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum membro encontrado.</p>
              ) : (
                <ul className="space-y-3">
                  {membersQuery.data?.map((member) => (
                    <li key={member.id} className="rounded-md border border-border p-3 text-sm">
                      <div className="font-mono text-xs text-muted-foreground">
                        Usuário: {member.user_id}
                      </div>
                      <div className="mt-1">
                        Papéis:{" "}
                        {member.member_roles
                          .map((mr) => mr.roles?.code)
                          .filter(Boolean)
                          .join(", ") || "sem papel atribuído"}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {selected.canManage && (
              <section>
                <h2 className="mb-4 text-xl">Convidar membro</h2>
                <form onSubmit={handleInviteSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="invite-email">E-mail do convidado</Label>
                    <Input id="invite-email" name="email" type="email" required />
                  </div>
                  <div>
                    <Label htmlFor="invite-role">Papel inicial</Label>
                    <select
                      id="invite-role"
                      value={inviteRole}
                      onChange={(e) =>
                        setInviteRole(
                          e.target.value as (typeof DELEGABLE_ROLE_OPTIONS)[number]["code"],
                        )
                      }
                      className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      {DELEGABLE_ROLE_OPTIONS.map((opt) => (
                        <option key={opt.code} value={opt.code}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Button type="submit" disabled={inviting.isPending}>
                    {inviting.isPending ? "Gerando convite…" : "Criar convite"}
                  </Button>
                </form>

                {generatedToken && (
                  <div className="mt-4 rounded-md border border-border bg-muted/40 p-3 text-xs">
                    <p className="font-medium">Token gerado (exibido apenas uma vez):</p>
                    <code className="mt-1 block break-all select-all">{generatedToken}</code>
                  </div>
                )}

                <h3 className="mb-3 mt-6 text-base font-medium">Convites registrados</h3>
                {invitationsQuery.isLoading ? (
                  <p className="text-sm text-muted-foreground">Carregando convites…</p>
                ) : (invitationsQuery.data?.length ?? 0) === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhum convite registrado.</p>
                ) : (
                  <ul className="space-y-2">
                    {invitationsQuery.data?.map((inv) => (
                      <li
                        key={inv.id}
                        className="flex items-center justify-between gap-2 rounded-md border border-border p-3 text-sm"
                      >
                        <div>
                          <div className="font-medium">{inv.email}</div>
                          <div className="text-xs text-muted-foreground">Status: {inv.status}</div>
                        </div>
                        {inv.status === "pending" && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={revoking.isPending}
                            onClick={() => revoking.mutate({ data: { invitationId: inv.id } })}
                          >
                            Revogar
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>
        )}

        <section className="mt-10 border-t border-border pt-8">
          <h2 className="mb-4 text-xl">Privacidade e LGPD (titular)</h2>
          <div className="grid gap-8 md:grid-cols-2">
            <form onSubmit={handlePrivacySubmit} className="space-y-4">
              <div>
                <Label htmlFor="privacy-type">Tipo de solicitação</Label>
                <select
                  id="privacy-type"
                  value={privacyType}
                  onChange={(e) =>
                    setPrivacyType(e.target.value as (typeof PRIVACY_TYPE_OPTIONS)[number]["value"])
                  }
                  className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {PRIVACY_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="privacy-notes">Observações (opcional)</Label>
                <textarea
                  id="privacy-notes"
                  name="notes"
                  maxLength={1000}
                  rows={3}
                  className="mt-1 flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <Button type="submit" variant="outline" disabled={requestingPrivacy.isPending}>
                {requestingPrivacy.isPending ? "Enviando…" : "Registrar solicitação LGPD"}
              </Button>
            </form>

            <div>
              <h3 className="mb-3 text-base font-medium">Minhas solicitações</h3>
              {privacyQuery.isLoading ? (
                <p className="text-sm text-muted-foreground">Carregando solicitações…</p>
              ) : (privacyQuery.data?.length ?? 0) === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nenhuma solicitação registrada até o momento.
                </p>
              ) : (
                <ul className="space-y-2">
                  {privacyQuery.data?.map((req) => (
                    <li key={req.id} className="rounded-md border border-border p-3 text-sm">
                      <div className="font-medium">
                        {req.request_type} · {req.status}
                      </div>
                      {req.notes && (
                        <div className="mt-1 text-xs text-muted-foreground">{req.notes}</div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </section>
    </SiteShell>
  );
}
