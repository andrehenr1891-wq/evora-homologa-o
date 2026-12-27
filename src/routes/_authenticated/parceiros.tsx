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
  createSponsor,
  createSponsorshipContract,
  createSponsorshipDeliverable,
  createSupplier,
  createSupplierEngagement,
  getPartnersOverview,
  updateSponsorshipContractStatus,
  updateSponsorshipDeliverableStatus,
  updateSupplierEngagementStatus,
} from "@/lib/partners.functions";
import {
  DELIVERABLE_STATUSES,
  SPONSORSHIP_CONTRACT_STATUSES,
  SUPPLIER_ENGAGEMENT_STATUSES,
  createDeliverableSchema,
  createEngagementSchema,
  createSponsorSchema,
  createSponsorshipContractSchema,
  createSupplierSchema,
} from "@/modules/partners/schemas";

const orgsQueryOptions = () =>
  queryOptions({ queryKey: ["organizations"], queryFn: () => listOrganizations(), retry: false });

export const Route = createFileRoute("/_authenticated/parceiros")({
  validateSearch: z.object({ org: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(orgsQueryOptions()),
  head: () => ({
    meta: [
      { title: "Fornecedores e Patrocinadores — EVORA" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PartnersPage,
});

function PartnersPage() {
  const { data: organizations } = useSuspenseQuery(orgsQueryOptions());
  const { org } = Route.useSearch();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState("");

  const selectedOrg =
    organizations.find((item) => item.id === org) ??
    (organizations.length === 1 ? organizations[0] : undefined);

  const fetchOverview = useServerFn(getPartnersOverview);
  const createSupplierFn = useServerFn(createSupplier);
  const createEngagementFn = useServerFn(createSupplierEngagement);
  const updateEngagementFn = useServerFn(updateSupplierEngagementStatus);
  const createSponsorFn = useServerFn(createSponsor);
  const createContractFn = useServerFn(createSponsorshipContract);
  const updateContractFn = useServerFn(updateSponsorshipContractStatus);
  const createDeliverableFn = useServerFn(createSponsorshipDeliverable);
  const updateDeliverableFn = useServerFn(updateSponsorshipDeliverableStatus);

  const overviewQuery = useQuery({
    queryKey: ["partners-overview", selectedOrg?.id],
    queryFn: () => fetchOverview({ data: { organizationId: selectedOrg!.id } }),
    enabled: Boolean(selectedOrg?.id),
    retry: false,
  });

  const invalidatePartners = () =>
    queryClient.invalidateQueries({ queryKey: ["partners-overview", selectedOrg?.id] });

  const supplierMutation = useMutation({
    mutationFn: createSupplierFn,
    onSuccess: async () => {
      setFeedback("Fornecedor cadastrado.");
      await invalidatePartners();
    },
    onError: (err) =>
      setFeedback(err instanceof Error ? err.message : "Erro ao cadastrar fornecedor."),
  });

  const engagementMutation = useMutation({
    mutationFn: createEngagementFn,
    onSuccess: async () => {
      setFeedback("Fornecedor vinculado ao evento.");
      await invalidatePartners();
    },
    onError: (err) =>
      setFeedback(err instanceof Error ? err.message : "Erro ao vincular fornecedor."),
  });

  const engagementStatusMutation = useMutation({
    mutationFn: updateEngagementFn,
    onSuccess: async () => {
      await invalidatePartners();
    },
  });

  const sponsorMutation = useMutation({
    mutationFn: createSponsorFn,
    onSuccess: async () => {
      setFeedback("Patrocinador cadastrado.");
      await invalidatePartners();
    },
    onError: (err) =>
      setFeedback(err instanceof Error ? err.message : "Erro ao cadastrar patrocinador."),
  });

  const contractMutation = useMutation({
    mutationFn: createContractFn,
    onSuccess: async () => {
      setFeedback("Cota de patrocínio registrada.");
      await invalidatePartners();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao criar cota."),
  });

  const contractStatusMutation = useMutation({
    mutationFn: updateContractFn,
    onSuccess: async () => {
      await invalidatePartners();
    },
  });

  const deliverableMutation = useMutation({
    mutationFn: createDeliverableFn,
    onSuccess: async () => {
      await invalidatePartners();
    },
  });

  const deliverableStatusMutation = useMutation({
    mutationFn: updateDeliverableFn,
    onSuccess: async () => {
      await invalidatePartners();
    },
  });

  function handleCreateSupplier(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const rawEmail = String(fd.get("email") ?? "").trim();
    const rawRegion = String(fd.get("serviceRegion") ?? "").trim();
    const candidate: Record<string, unknown> = {
      organizationId: selectedOrg.id,
      name: String(fd.get("name") ?? "").trim(),
      category: String(fd.get("category") ?? "").trim(),
    };
    if (rawEmail) candidate["email"] = rawEmail;
    if (rawRegion) candidate["serviceRegion"] = rawRegion;

    const parsed = createSupplierSchema.safeParse(candidate);
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Fornecedor inválido.");
      return;
    }
    supplierMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  function handleCreateEngagement(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const rawAmount = String(fd.get("quotedBrl") ?? "").trim();
    const candidate: Record<string, unknown> = {
      organizationId: selectedOrg.id,
      eventId: String(fd.get("eventId") ?? ""),
      supplierId: String(fd.get("supplierId") ?? ""),
      serviceDescription: String(fd.get("serviceDescription") ?? "").trim(),
    };
    if (rawAmount) candidate["quotedAmountCents"] = Math.round(Number(rawAmount) * 100);

    const parsed = createEngagementSchema.safeParse(candidate);
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Contratação inválida.");
      return;
    }
    engagementMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  function handleCreateSponsor(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const rawSegment = String(fd.get("segment") ?? "").trim();
    const rawEmail = String(fd.get("contactEmail") ?? "").trim();
    const candidate: Record<string, unknown> = {
      organizationId: selectedOrg.id,
      name: String(fd.get("name") ?? "").trim(),
    };
    if (rawSegment) candidate["segment"] = rawSegment;
    if (rawEmail) candidate["contactEmail"] = rawEmail;

    const parsed = createSponsorSchema.safeParse(candidate);
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Patrocinador inválido.");
      return;
    }
    sponsorMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  function handleCreateContract(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const parsed = createSponsorshipContractSchema.safeParse({
      organizationId: selectedOrg.id,
      eventId: String(fd.get("eventId") ?? ""),
      sponsorId: String(fd.get("sponsorId") ?? ""),
      packageName: String(fd.get("packageName") ?? "").trim(),
      amountCents: Math.round(Number(fd.get("amountBrl") ?? 0) * 100),
    });
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Cota de patrocínio inválida.");
      return;
    }
    contractMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  const overview = overviewQuery.data;

  return (
    <SiteShell>
      <section className="section-wrap space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="eyebrow">EVORA PLATFORM · FORNECEDORES E PATROCINADORES</div>
            <h1 className="mt-3 font-display text-3xl font-semibold">
              {selectedOrg ? `Parceiros · ${selectedOrg.name}` : "Fornecedores e Patrocinadores"}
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
          active="parceiros"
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
          <p className="text-sm text-muted-foreground">Carregando parceiros…</p>
        ) : (
          overview && (
            <div className="grid gap-8 lg:grid-cols-2">
              <section className="space-y-4 rounded-lg border border-border bg-card p-5">
                <h2 className="font-display text-xl font-semibold">Fornecedores e Contratações</h2>
                {overview.canManage && (
                  <form onSubmit={handleCreateSupplier} className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <Input name="name" placeholder="Nome do fornecedor *" required />
                      <Input name="category" placeholder="Categoria (Som, Segurança…) *" required />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Input name="email" type="email" placeholder="E-mail" />
                      <Input name="serviceRegion" placeholder="Região atendida" />
                    </div>
                    <Button type="submit" size="sm" variant="outline">
                      Cadastrar fornecedor
                    </Button>
                  </form>
                )}

                {overview.canManage &&
                  overview.suppliers.length > 0 &&
                  overview.events.length > 0 && (
                    <form
                      onSubmit={handleCreateEngagement}
                      className="space-y-2 border-t border-border pt-4"
                    >
                      <h3 className="text-sm font-medium">Vincular fornecedor a evento</h3>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          name="eventId"
                          required
                          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                        >
                          <option value="">Evento *</option>
                          {overview.events.map((ev) => (
                            <option key={ev.id} value={ev.id}>
                              {ev.title}
                            </option>
                          ))}
                        </select>
                        <select
                          name="supplierId"
                          required
                          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                        >
                          <option value="">Fornecedor *</option>
                          {overview.suppliers.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <Input name="serviceDescription" placeholder="Escopo / Serviço *" required />
                      <Input
                        name="quotedBrl"
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="Valor orçado R$"
                      />
                      <Button type="submit" size="sm">
                        Registrar solicitação/contratação
                      </Button>
                    </form>
                  )}

                <ul className="space-y-2 border-t border-border pt-4 text-sm">
                  {overview.engagements.map((eng) => (
                    <li
                      key={eng.id}
                      className="flex items-center justify-between gap-2 rounded border border-border p-2"
                    >
                      <div>
                        <div className="font-medium">
                          {eng.suppliers?.name ?? "Fornecedor"} · {eng.events?.title ?? "Evento"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {eng.service_description}
                          {eng.quoted_amount_cents !== null
                            ? ` · ${formatBrlFromCents(eng.quoted_amount_cents)}`
                            : ""}
                        </div>
                      </div>
                      <select
                        value={eng.status}
                        onChange={(e) =>
                          engagementStatusMutation.mutate({
                            data: {
                              engagementId: eng.id,
                              status: e.target
                                .value as (typeof SUPPLIER_ENGAGEMENT_STATUSES)[number],
                            },
                          })
                        }
                        className="h-8 rounded border border-input bg-background px-2 text-xs"
                      >
                        {SUPPLIER_ENGAGEMENT_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="space-y-4 rounded-lg border border-border bg-card p-5">
                <h2 className="font-display text-xl font-semibold">
                  Patrocinadores, Cotas e Entregas
                </h2>
                {overview.canManage && (
                  <form onSubmit={handleCreateSponsor} className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <Input name="name" placeholder="Nome do patrocinador *" required />
                      <Input name="segment" placeholder="Segmento" />
                    </div>
                    <Input name="contactEmail" type="email" placeholder="E-mail de contato" />
                    <Button type="submit" size="sm" variant="outline">
                      Cadastrar patrocinador
                    </Button>
                  </form>
                )}

                {overview.canManage &&
                  overview.sponsors.length > 0 &&
                  overview.events.length > 0 && (
                    <form
                      onSubmit={handleCreateContract}
                      className="space-y-2 border-t border-border pt-4"
                    >
                      <h3 className="text-sm font-medium">Nova cota de patrocínio</h3>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          name="eventId"
                          required
                          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                        >
                          <option value="">Evento *</option>
                          {overview.events.map((ev) => (
                            <option key={ev.id} value={ev.id}>
                              {ev.title}
                            </option>
                          ))}
                        </select>
                        <select
                          name="sponsorId"
                          required
                          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                        >
                          <option value="">Patrocinador *</option>
                          {overview.sponsors.map((sp) => (
                            <option key={sp.id} value={sp.id}>
                              {sp.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Input name="packageName" placeholder="Cota (Ouro, Master…) *" required />
                        <Input
                          name="amountBrl"
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="Valor R$ *"
                          required
                        />
                      </div>
                      <Button type="submit" size="sm">
                        Criar cota
                      </Button>
                    </form>
                  )}

                <ul className="space-y-3 border-t border-border pt-4 text-sm">
                  {overview.contracts.map((contract) => (
                    <li key={contract.id} className="space-y-2 rounded border border-border p-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="font-medium">
                            {contract.sponsors?.name ?? "Patrocinador"} · {contract.package_name}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {contract.events?.title ?? "Evento"} ·{" "}
                            {formatBrlFromCents(contract.amount_cents)}
                          </div>
                        </div>
                        <select
                          value={contract.status}
                          onChange={(e) =>
                            contractStatusMutation.mutate({
                              data: {
                                contractId: contract.id,
                                status: e.target
                                  .value as (typeof SPONSORSHIP_CONTRACT_STATUSES)[number],
                              },
                            })
                          }
                          className="h-8 rounded border border-input bg-background px-2 text-xs"
                        >
                          {SPONSORSHIP_CONTRACT_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1 pl-2">
                        {(contract.sponsorship_deliverables ?? []).map((del) => (
                          <div
                            key={del.id}
                            className="flex items-center justify-between text-xs text-muted-foreground"
                          >
                            <span>{del.title}</span>
                            <select
                              value={del.status}
                              onChange={(e) =>
                                deliverableStatusMutation.mutate({
                                  data: {
                                    deliverableId: del.id,
                                    status: e.target.value as (typeof DELIVERABLE_STATUSES)[number],
                                  },
                                })
                              }
                              className="h-7 rounded border border-input bg-background px-1 text-xs"
                            >
                              {DELIVERABLE_STATUSES.map((ds) => (
                                <option key={ds} value={ds}>
                                  {ds}
                                </option>
                              ))}
                            </select>
                          </div>
                        ))}
                        {overview.canManage && (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const form = e.currentTarget;
                              const title = String(new FormData(form).get("title") ?? "").trim();
                              const parsed = createDeliverableSchema.safeParse({
                                organizationId: selectedOrg.id,
                                contractId: contract.id,
                                title,
                              });
                              if (parsed.success) {
                                deliverableMutation.mutate(
                                  { data: parsed.data },
                                  { onSuccess: () => form.reset() },
                                );
                              }
                            }}
                            className="flex gap-2 pt-1"
                          >
                            <Input
                              name="title"
                              placeholder="Nova contrapartida…"
                              className="h-8 text-xs"
                            />
                            <Button
                              type="submit"
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs"
                            >
                              Adicionar
                            </Button>
                          </form>
                        )}
                      </div>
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
