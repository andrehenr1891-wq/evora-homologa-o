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
  createCoupon,
  createTicketOrder,
  createTicketType,
  getTicketsOverview,
  performTicketCheckin,
} from "@/lib/tickets.functions";
import {
  COUPON_DISCOUNT_TYPES,
  createCouponSchema,
  createTicketOrderSchema,
  createTicketTypeSchema,
  performCheckinSchema,
} from "@/modules/tickets/schemas";

const orgsQueryOptions = () =>
  queryOptions({ queryKey: ["organizations"], queryFn: () => listOrganizations(), retry: false });

export const Route = createFileRoute("/_authenticated/tickets")({
  validateSearch: z.object({ org: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(orgsQueryOptions()),
  head: () => ({
    meta: [{ title: "EVORA Tickets & Check-in — EVORA" }, { name: "robots", content: "noindex" }],
  }),
  component: TicketsPage,
});

function TicketsPage() {
  const { data: organizations } = useSuspenseQuery(orgsQueryOptions());
  const { org } = Route.useSearch();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState("");
  const [issuedTokens, setIssuedTokens] = useState<string[]>([]);

  const selectedOrg =
    organizations.find((item) => item.id === org) ??
    (organizations.length === 1 ? organizations[0] : undefined);

  const fetchOverview = useServerFn(getTicketsOverview);
  const createTypeFn = useServerFn(createTicketType);
  const createCouponFn = useServerFn(createCoupon);
  const createOrderFn = useServerFn(createTicketOrder);
  const checkinFn = useServerFn(performTicketCheckin);

  const overviewQuery = useQuery({
    queryKey: ["tickets-overview", selectedOrg?.id],
    queryFn: () => fetchOverview({ data: { organizationId: selectedOrg!.id } }),
    enabled: Boolean(selectedOrg?.id),
    retry: false,
  });

  const invalidateTickets = () =>
    queryClient.invalidateQueries({ queryKey: ["tickets-overview", selectedOrg?.id] });

  const typeMutation = useMutation({
    mutationFn: createTypeFn,
    onSuccess: async () => {
      setFeedback("Tipo de ingresso criado.");
      await invalidateTickets();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao criar ingresso."),
  });

  const couponMutation = useMutation({
    mutationFn: createCouponFn,
    onSuccess: async () => {
      setFeedback("Cupom criado.");
      await invalidateTickets();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao criar cupom."),
  });

  const orderMutation = useMutation({
    mutationFn: createOrderFn,
    onSuccess: async (res) => {
      setIssuedTokens(res.issued_tokens ?? []);
      setFeedback(
        res.status === "paid"
          ? `Inscrição gratuita confirmada (${res.issued_tokens.length} ingresso(s) emitido(s)).`
          : `Pedido ${res.order_id.slice(0, 8)} criado como pendente de pagamento (gateway aguarda credenciais).`,
      );
      await invalidateTickets();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao gerar pedido."),
  });

  const checkinMutation = useMutation({
    mutationFn: checkinFn,
    onSuccess: async (res) => {
      setFeedback(
        `Check-in: ${res.result.toUpperCase()}${
          res.participant_name ? ` — ${res.participant_name}` : ""
        }`,
      );
      await invalidateTickets();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro no check-in."),
  });

  const overview = overviewQuery.data;

  function handleCreateType(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const parsed = createTicketTypeSchema.safeParse({
      organizationId: selectedOrg.id,
      eventId: String(fd.get("eventId") ?? ""),
      name: String(fd.get("name") ?? "").trim(),
      priceCents: Math.round(Number(fd.get("priceBrl") ?? 0) * 100),
      quantityTotal: Number(fd.get("quantityTotal") ?? 1),
      showRemainingStock: fd.get("showStock") === "on",
    });
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Ingresso inválido.");
      return;
    }
    typeMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  function handleCreateCoupon(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const parsed = createCouponSchema.safeParse({
      organizationId: selectedOrg.id,
      eventId: String(fd.get("eventId") ?? ""),
      code: String(fd.get("code") ?? ""),
      discountType: String(fd.get("discountType") ?? "percent_bps"),
      discountValue: Number(fd.get("discountValue") ?? 0),
    });
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Cupom inválido.");
      return;
    }
    couponMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  function handleCreateOrder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!overview) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const ticketTypeId = String(fd.get("ticketTypeId") ?? "");
    const tt = overview.ticketTypes.find((t) => t.id === ticketTypeId);
    if (!tt) {
      setFeedback("Selecione um tipo de ingresso.");
      return;
    }
    const rawCoupon = String(fd.get("couponCode") ?? "").trim();
    const buyerName = String(fd.get("buyerName") ?? "").trim();
    const participantName = String(fd.get("participantName") ?? "").trim() || buyerName;
    const candidate: Record<string, unknown> = {
      eventId: tt.event_id,
      ticketTypeId: tt.id,
      quantity: 1,
      buyerName,
      buyerEmail: String(fd.get("buyerEmail") ?? "").trim(),
      participantNames: [participantName],
    };
    if (rawCoupon) candidate["couponCode"] = rawCoupon;

    const parsed = createTicketOrderSchema.safeParse(candidate);
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Dados do pedido inválidos.");
      return;
    }
    orderMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  function handleCheckin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const parsed = performCheckinSchema.safeParse({
      organizationId: selectedOrg.id,
      eventId: String(fd.get("eventId") ?? ""),
      qrToken: String(fd.get("qrToken") ?? ""),
      deviceLabel: "web-operator",
    });
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Token QR inválido.");
      return;
    }
    checkinMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  return (
    <SiteShell>
      <section className="section-wrap space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="eyebrow">EVORA TICKETS · INGRESSOS E CREDENCIAMENTO</div>
            <h1 className="mt-3 font-display text-3xl font-semibold">
              {selectedOrg ? `Tickets · ${selectedOrg.name}` : "EVORA Tickets"}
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
          active="tickets"
        />

        <aside className="notice">
          Pagamentos pagos permanecem em estado pendente até configuração das credenciais do gateway
          (Asaas / Mercado Pago / Stripe). Inscrições gratuitas emitem QR Code seguro imediatamente.
          Em modo offline desconectado entre múltiplos dispositivos, o bloqueio global em tempo real
          exige sincronização online.
        </aside>

        {feedback && (
          <p role="status" className="text-sm font-medium">
            {feedback}
          </p>
        )}

        {issuedTokens.length > 0 && (
          <div className="rounded-lg border border-border bg-muted/40 p-4 text-xs">
            <div className="font-medium">
              Tokens QR emitidos (sem PII, exibidos apenas no ato da emissão):
            </div>
            {issuedTokens.map((tk) => (
              <code key={tk} className="mt-1 block break-all select-all">
                {tk}
              </code>
            ))}
          </div>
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
          <p className="text-sm text-muted-foreground">Carregando ingressos…</p>
        ) : (
          overview && (
            <div className="grid gap-8 lg:grid-cols-2">
              <section className="space-y-4 rounded-lg border border-border bg-card p-5">
                <h2 className="font-display text-xl font-semibold">Ingressos, Lotes e Cupons</h2>
                {overview.canManage && overview.events.length > 0 && (
                  <form onSubmit={handleCreateType} className="space-y-2">
                    <select
                      name="eventId"
                      required
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    >
                      <option value="">Evento *</option>
                      {overview.events.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.title}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-3 gap-2">
                      <Input name="name" placeholder="Lote / Tipo *" required />
                      <Input
                        name="priceBrl"
                        type="number"
                        step="0.01"
                        min="0"
                        defaultValue="0"
                        placeholder="Preço R$"
                        required
                      />
                      <Input
                        name="quantityTotal"
                        type="number"
                        min="1"
                        defaultValue="100"
                        placeholder="Qtd"
                        required
                      />
                    </div>
                    <Button type="submit" size="sm" variant="outline">
                      Criar ingresso
                    </Button>
                  </form>
                )}

                {overview.canManage && overview.events.length > 0 && (
                  <form
                    onSubmit={handleCreateCoupon}
                    className="space-y-2 border-t border-border pt-4"
                  >
                    <h3 className="text-sm font-medium">Novo cupom</h3>
                    <div className="grid grid-cols-3 gap-2">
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
                      <Input name="code" placeholder="CÓDIGO *" required />
                      <select
                        name="discountType"
                        defaultValue="percent_bps"
                        className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                      >
                        {COUPON_DISCOUNT_TYPES.map((dt) => (
                          <option key={dt} value={dt}>
                            {dt === "percent_bps" ? "% (bps: 1000=10%)" : "Centavos fixos"}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Input
                      name="discountValue"
                      type="number"
                      min="1"
                      placeholder="Valor *"
                      required
                    />
                    <Button type="submit" size="sm" variant="outline">
                      Criar cupom
                    </Button>
                  </form>
                )}

                <ul className="space-y-2 border-t border-border pt-4 text-sm">
                  {overview.ticketTypes.map((tt) => (
                    <li
                      key={tt.id}
                      className="flex items-center justify-between rounded border border-border p-2"
                    >
                      <div>
                        <div className="font-medium">
                          {tt.name} · {tt.events?.title ?? "Evento"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {tt.price_cents === 0 ? "Gratuito" : formatBrlFromCents(tt.price_cents)} ·
                          Vendidos {tt.quantity_sold}/{tt.quantity_total}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="space-y-4 rounded-lg border border-border bg-card p-5">
                <h2 className="font-display text-xl font-semibold">Checkout e Check-in (QR)</h2>
                {overview.ticketTypes.length > 0 && (
                  <form onSubmit={handleCreateOrder} className="space-y-2">
                    <h3 className="text-sm font-medium">Emitir / Solicitar ingresso</h3>
                    <select
                      name="ticketTypeId"
                      required
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    >
                      <option value="">Selecione o ingresso *</option>
                      {overview.ticketTypes.map((tt) => (
                        <option key={tt.id} value={tt.id}>
                          {tt.events?.title ?? "Evento"} — {tt.name} (
                          {tt.price_cents === 0 ? "Gratuito" : formatBrlFromCents(tt.price_cents)})
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <Input name="buyerName" placeholder="Nome do comprador *" required />
                      <Input name="buyerEmail" type="email" placeholder="E-mail *" required />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Input name="participantName" placeholder="Nome do participante" />
                      <Input name="couponCode" placeholder="Cupom (opcional)" />
                    </div>
                    <Button type="submit" size="sm">
                      Confirmar inscrição / pedido
                    </Button>
                  </form>
                )}

                {overview.canCheckin && overview.events.length > 0 && (
                  <form onSubmit={handleCheckin} className="space-y-2 border-t border-border pt-4">
                    <h3 className="text-sm font-medium">Check-in de credenciamento</h3>
                    <select
                      name="eventId"
                      required
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    >
                      <option value="">Evento *</option>
                      {overview.events.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.title}
                        </option>
                      ))}
                    </select>
                    <Input name="qrToken" placeholder="Cole ou leia o token QR *" required />
                    <Button type="submit" size="sm" variant="outline">
                      Validar check-in
                    </Button>
                  </form>
                )}

                <ul className="space-y-2 border-t border-border pt-4 text-xs">
                  {overview.checkins.map((c) => (
                    <li key={c.id} className="rounded border border-border p-2 font-mono">
                      {c.checked_in_at} · {c.result.toUpperCase()} ·{" "}
                      {c.tickets?.participant_name ?? "Token inválido"}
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
