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
import {
  createMarketplaceListing,
  createMarketplaceOrder,
  getMarketOverview,
  sendMarketplaceProposal,
  updateMarketplaceOrderStatus,
} from "@/lib/market.functions";
import { listOrganizations } from "@/lib/organizations.functions";
import { compareMarketplaceProposals } from "@/modules/market/ranking";
import { createListingSchema, createMarketOrderSchema } from "@/modules/market/schemas";

const orgsQueryOptions = () =>
  queryOptions({ queryKey: ["organizations"], queryFn: () => listOrganizations(), retry: false });

export const Route = createFileRoute("/_authenticated/market")({
  validateSearch: z.object({ org: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(orgsQueryOptions()),
  head: () => ({
    meta: [{ title: "EVORA Market — EVORA" }, { name: "robots", content: "noindex" }],
  }),
  component: MarketPage,
});

function MarketPage() {
  const { data: organizations } = useSuspenseQuery(orgsQueryOptions());
  const { org } = Route.useSearch();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const selectedOrg =
    organizations.find((item) => item.id === org) ??
    (organizations.length === 1 ? organizations[0] : undefined);

  const fetchOverview = useServerFn(getMarketOverview);
  const createListingFn = useServerFn(createMarketplaceListing);
  const createOrderFn = useServerFn(createMarketplaceOrder);
  const sendProposalFn = useServerFn(sendMarketplaceProposal);
  const updateStatusFn = useServerFn(updateMarketplaceOrderStatus);

  const overviewQuery = useQuery({
    queryKey: ["market-overview", selectedOrg?.id],
    queryFn: () => fetchOverview({ data: { organizationId: selectedOrg!.id } }),
    enabled: Boolean(selectedOrg?.id),
    retry: false,
  });

  const invalidateMarket = () =>
    queryClient.invalidateQueries({ queryKey: ["market-overview", selectedOrg?.id] });

  const listingMutation = useMutation({
    mutationFn: createListingFn,
    onSuccess: async () => {
      setFeedback("Serviço publicado no EVORA Market.");
      await invalidateMarket();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao publicar serviço."),
  });

  const orderMutation = useMutation({
    mutationFn: createOrderFn,
    onSuccess: async () => {
      setFeedback("Solicitação de orçamento enviada ao fornecedor.");
      await invalidateMarket();
    },
    onError: (err) =>
      setFeedback(err instanceof Error ? err.message : "Erro ao solicitar orçamento."),
  });

  const proposalMutation = useMutation({
    mutationFn: sendProposalFn,
    onSuccess: async () => {
      setFeedback("Proposta enviada.");
      await invalidateMarket();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao enviar proposta."),
  });

  const statusMutation = useMutation({
    mutationFn: updateStatusFn,
    onSuccess: async () => {
      setFeedback("Pedido atualizado.");
      await invalidateMarket();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao atualizar pedido."),
  });

  const overview = overviewQuery.data;

  function handleCreateListing(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const rawPrice = String(fd.get("basePriceBrl") ?? "").trim();
    const rawRegion = String(fd.get("serviceRegion") ?? "").trim();
    const candidate: Record<string, unknown> = {
      organizationId: selectedOrg.id,
      categoryId: String(fd.get("categoryId") ?? ""),
      title: String(fd.get("title") ?? "").trim(),
      description: String(fd.get("description") ?? "").trim(),
      pricingMode: rawPrice ? "fixed_from" : "quote_only",
      published: true,
    };
    if (rawPrice) candidate["basePriceCents"] = Math.round(Number(rawPrice) * 100);
    if (rawRegion) candidate["serviceRegion"] = rawRegion;

    const parsed = createListingSchema.safeParse(candidate);
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Serviço inválido.");
      return;
    }
    listingMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  function handleRequestQuote(
    e: FormEvent<HTMLFormElement>,
    listingId: string,
    sellerOrganizationId: string,
  ) {
    e.preventDefault();
    if (!selectedOrg) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const rawEvent = String(fd.get("eventId") ?? "").trim();
    const candidate: Record<string, unknown> = {
      buyerOrganizationId: selectedOrg.id,
      sellerOrganizationId,
      listingId,
      requestNotes: String(fd.get("requestNotes") ?? "").trim(),
    };
    if (rawEvent) candidate["eventId"] = rawEvent;

    const parsed = createMarketOrderSchema.safeParse(candidate);
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Solicitação inválida.");
      return;
    }
    orderMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  const filteredListings = (overview?.listings ?? []).filter((item) => {
    const matchesCategory = !categoryFilter || item.category_id === categoryFilter;
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      (item.service_region ?? "").toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  return (
    <SiteShell>
      <section className="section-wrap space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="eyebrow">EVORA MARKET · MARKETPLACE DE SERVIÇOS</div>
            <h1 className="mt-3 font-display text-3xl font-semibold">
              {selectedOrg ? `Market · ${selectedOrg.name}` : "EVORA Market"}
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
          active="market"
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
          <p className="text-sm text-muted-foreground">Carregando catálogo…</p>
        ) : (
          overview && (
            <div className="grid gap-8 lg:grid-cols-2">
              <section className="space-y-4 rounded-lg border border-border bg-card p-5">
                <h2 className="font-display text-xl font-semibold">Catálogo de Serviços</h2>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar serviço ou região…"
                  />
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="h-10 rounded-md border border-input bg-background px-2 text-sm"
                  >
                    <option value="">Todas as categorias</option>
                    {overview.categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <ul className="space-y-3">
                  {filteredListings.map((listing) => (
                    <li
                      key={listing.id}
                      className="space-y-2 rounded border border-border p-3 text-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-medium">{listing.title}</div>
                          <div className="text-xs text-muted-foreground">
                            {listing.marketplace_categories?.name ?? "Serviço"} ·{" "}
                            {listing.organizations?.name ?? "Fornecedor"}
                            {listing.service_region ? ` · ${listing.service_region}` : ""}
                          </div>
                        </div>
                        <span className="font-mono text-xs">
                          {listing.base_price_cents !== null
                            ? `A partir de ${formatBrlFromCents(listing.base_price_cents)}`
                            : "Sob orçamento"}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">{listing.description}</p>
                      <form
                        onSubmit={(e) => handleRequestQuote(e, listing.id, listing.organization_id)}
                        className="flex flex-wrap gap-2 pt-1"
                      >
                        <select
                          name="eventId"
                          className="h-8 rounded border border-input bg-background px-2 text-xs"
                        >
                          <option value="">Evento (opcional)</option>
                          {overview.events.map((ev) => (
                            <option key={ev.id} value={ev.id}>
                              {ev.title}
                            </option>
                          ))}
                        </select>
                        <Input
                          name="requestNotes"
                          placeholder="Descreva sua necessidade *"
                          className="h-8 flex-1 text-xs"
                          required
                        />
                        <Button type="submit" size="sm" variant="outline" className="h-8 text-xs">
                          Solicitar orçamento
                        </Button>
                      </form>
                    </li>
                  ))}
                </ul>

                {overview.canManage && (
                  <form
                    onSubmit={handleCreateListing}
                    className="space-y-2 border-t border-border pt-4"
                  >
                    <h3 className="text-sm font-medium">Publicar serviço no Market</h3>
                    <select
                      name="categoryId"
                      required
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    >
                      <option value="">Categoria *</option>
                      {overview.categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                    <Input name="title" placeholder="Título do serviço *" required />
                    <div className="grid grid-cols-2 gap-2">
                      <Input name="serviceRegion" placeholder="Região atendida" />
                      <Input
                        name="basePriceBrl"
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="Preço base R$ (opcional)"
                      />
                    </div>
                    <textarea
                      name="description"
                      rows={3}
                      placeholder="Descrição detalhada *"
                      required
                      className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                    <Button type="submit" size="sm">
                      Publicar serviço
                    </Button>
                  </form>
                )}
              </section>

              <section className="space-y-4 rounded-lg border border-border bg-card p-5">
                <h2 className="font-display text-xl font-semibold">
                  Solicitações, Propostas e Pedidos
                </h2>
                <ul className="space-y-3 text-sm">
                  {overview.orders.map((order) => (
                    <li key={order.id} className="space-y-2 rounded border border-border p-3">
                      <div className="flex items-center justify-between">
                        <div className="font-medium">
                          {order.marketplace_listings?.title ?? "Serviço"}
                        </div>
                        <span className="font-mono text-xs">{order.status}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{order.request_notes}</p>
                      {order.proposed_amount_cents !== null && (
                        <div className="text-xs font-mono">
                          Proposta: {formatBrlFromCents(order.proposed_amount_cents)} (comissão:{" "}
                          {formatBrlFromCents(order.commission_amount_cents)})
                        </div>
                      )}

                      {order.seller_organization_id === selectedOrg.id &&
                        order.status === "quote_requested" && (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const amount = Number(
                                new FormData(e.currentTarget).get("amountBrl") ?? 0,
                              );
                              proposalMutation.mutate({
                                data: {
                                  orderId: order.id,
                                  proposedAmountCents: Math.round(amount * 100),
                                  commissionRateBps: 0,
                                },
                              });
                            }}
                            className="flex gap-2"
                          >
                            <Input
                              name="amountBrl"
                              type="number"
                              step="0.01"
                              min="1"
                              placeholder="Proposta R$"
                              className="h-8 text-xs"
                              required
                            />
                            <Button type="submit" size="sm" className="h-8 text-xs">
                              Enviar proposta
                            </Button>
                          </form>
                        )}

                      {order.buyer_organization_id === selectedOrg.id &&
                        order.status === "proposal_sent" && (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              className="h-8 text-xs"
                              onClick={() =>
                                statusMutation.mutate({
                                  data: {
                                    orderId: order.id,
                                    status: "accepted",
                                    termsAccepted: true,
                                  },
                                })
                              }
                            >
                              Aceitar proposta
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs"
                              onClick={() =>
                                statusMutation.mutate({
                                  data: { orderId: order.id, status: "declined" },
                                })
                              }
                            >
                              Recusar
                            </Button>
                          </div>
                        )}

                      {order.status === "accepted" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs"
                          onClick={() =>
                            statusMutation.mutate({
                              data: { orderId: order.id, status: "completed" },
                            })
                          }
                        >
                          Marcar como concluído
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>

                {(() => {
                  const comparison = compareMarketplaceProposals(
                    overviewQuery.data.orders
                      .filter((o) => (o.proposed_amount_cents ?? 0) > 0)
                      .map((o) => ({
                        id: o.id,
                        listingTitle: o.marketplace_listings?.title ?? "Serviço",
                        proposedAmountCents: o.proposed_amount_cents ?? 0,
                        commissionCents: o.commission_amount_cents ?? 0,
                        status: o.status,
                        sellerCompletedOrders: overviewQuery.data!.orders.filter(
                          (x) =>
                            x.seller_organization_id === o.seller_organization_id &&
                            x.status === "completed",
                        ).length,
                      })),
                  );
                  if (comparison.ranked.length === 0) return null;
                  return (
                    <div className="mt-6 rounded-xl border border-border bg-card p-5">
                      <h3 className="font-display text-base font-semibold">
                        Comparador de Propostas Recebidas
                      </h3>
                      <div className="mt-3 overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-border text-muted-foreground">
                            <tr>
                              <th className="py-2 pr-4">Serviço</th>
                              <th className="py-2 pr-4">Valor Proposto</th>
                              <th className="py-2 pr-4">Entregas Concluídas</th>
                              <th className="py-2">Destaque</th>
                            </tr>
                          </thead>
                          <tbody>
                            {comparison.ranked.map((item) => (
                              <tr key={item.id} className="border-b border-border/60">
                                <td className="py-2 pr-4 font-medium">{item.listingTitle}</td>
                                <td className="py-2 pr-4 font-mono">
                                  {formatBrlFromCents(item.proposedAmountCents)}
                                </td>
                                <td className="py-2 pr-4">{item.sellerCompletedOrders}</td>
                                <td className="py-2">
                                  {item.id === comparison.bestPriceOrderId ? (
                                    <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[11px] text-emerald-300">
                                      Menor valor
                                    </span>
                                  ) : (
                                    item.status
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })()}
              </section>
            </div>
          )
        )}
      </section>
    </SiteShell>
  );
}
