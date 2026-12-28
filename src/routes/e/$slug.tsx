import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Ticket } from "lucide-react";
import { useEffect, useState } from "react";
import { SiteShell } from "@/components/brand/site-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/modules/identity/session-context";
import { formatBrlFromCents } from "@/modules/finance/schemas";
import { sanitizeEventHtml } from "@/lib/sanitize-html";
import { calculatePublicCheckoutTotal, type PublicCouponDiscount } from "@/modules/portal/checkout";
import {
  checkoutPublicTicketOrder,
  getPublicEventBySlug,
  validatePublicCoupon,
} from "@/lib/portal.functions";

const publicEventOptions = (slug: string) =>
  queryOptions({
    queryKey: ["public-event", slug],
    queryFn: () => getPublicEventBySlug({ data: { slug } }),
    retry: false,
  });

export const Route = createFileRoute("/e/$slug")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(publicEventOptions(params.slug)),
  head: () => ({
    meta: [{ title: "Evento & Ingressos — EVORA" }],
  }),
  component: PublicEventDetailPage,
});

function PublicEventDetailPage() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(publicEventOptions(slug));
  const { signedIn } = useSession();

  const validateCouponFn = useServerFn(validatePublicCoupon);
  const checkoutFn = useServerFn(checkoutPublicTicketOrder);

  const [bibFilter, setBibFilter] = useState("");
  const [selectedTicketId, setSelectedTicketId] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [participantNames, setParticipantNames] = useState<string[]>([""]);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<PublicCouponDiscount | null>(null);
  const [checkoutFeedback, setCheckoutFeedback] = useState("");
  const [issuedResult, setIssuedResult] = useState<{
    order_id?: string;
    status?: string;
    total_cents?: number;
    issued_tokens?: string[];
  } | null>(null);

  useEffect(() => {
    if (data?.ticketTypes.length && !selectedTicketId) {
      setSelectedTicketId(data.ticketTypes[0]!.id);
    }
  }, [data, selectedTicketId]);

  useEffect(() => {
    setParticipantNames((prev) => {
      const next = Array.from({ length: quantity }, (_, idx) => prev[idx] ?? buyerName);
      return next;
    });
  }, [quantity, buyerName]);

  const couponMutation = useMutation({
    mutationFn: validateCouponFn,
    onSuccess: (res) => {
      setAppliedCoupon(res);
      setCheckoutFeedback(
        res.valid ? `Cupom ${res.code} aplicado!` : (res.reason ?? "Cupom inválido."),
      );
    },
    onError: () => setCheckoutFeedback("Não foi possível validar o cupom."),
  });

  const checkoutMutation = useMutation({
    mutationFn: checkoutFn,
    onSuccess: (res) => {
      setIssuedResult(res);
      setCheckoutFeedback("Pedido confirmado e ingressos emitidos na sua carteira!");
    },
    onError: (err) => {
      setCheckoutFeedback(
        err instanceof Error ? err.message : "Não foi possível finalizar o pedido.",
      );
    },
  });

  if (!data) {
    return (
      <SiteShell>
        <section className="section-wrap">
          <h1 className="font-display text-2xl font-semibold">Evento não encontrado</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Este evento não está publicado ou não é público.
          </p>
          <Button asChild variant="outline" size="sm" className="mt-4">
            <Link to="/ingressos">Voltar para Ticketeria</Link>
          </Button>
        </section>
      </SiteShell>
    );
  }

  const selectedTicket =
    data.ticketTypes.find((tt) => tt.id === selectedTicketId) ?? data.ticketTypes[0];
  const totals = selectedTicket
    ? calculatePublicCheckoutTotal({
        unitPriceCents: selectedTicket.price_cents,
        quantity,
        coupon: appliedCoupon,
      })
    : { subtotalCents: 0, discountCents: 0, totalCents: 0 };

  const redirectBackUrl = `/e/${slug}`;

  return (
    <SiteShell>
      <section className="section-wrap space-y-10">
        {data.event.banner_url && (
          <div className="overflow-hidden rounded-2xl border border-border">
            <img
              src={data.event.banner_url}
              alt={data.event.title}
              className="max-h-80 w-full object-cover"
            />
          </div>
        )}

        <div>
          <div className="eyebrow">{data.event.event_categories?.name ?? "EVENTO EVORA"}</div>
          <h1 className="mt-3 font-display text-3xl font-semibold">{data.event.title}</h1>
          {data.event.starts_at && (
            <p className="mt-2 font-mono text-sm text-muted-foreground">
              {new Date(data.event.starts_at).toLocaleString("pt-BR")}
            </p>
          )}
          {data.event.description && (
            <div
              className="prose prose-invert mt-4 max-w-3xl text-sm leading-7 text-muted-foreground"
              dangerouslySetInnerHTML={{ __html: sanitizeEventHtml(data.event.description) }}
            />
          )}
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <section className="space-y-4 rounded-xl border border-border bg-card p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">Ingressos e Checkout</h2>
              <Ticket size={20} className="text-highlight" />
            </div>

            {data.ticketTypes.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum lote ativo no momento.</p>
            ) : (
              <div className="space-y-4">
                <ul className="space-y-2 text-sm">
                  {data.ticketTypes.map((tt) => {
                    const active = tt.id === selectedTicket?.id;
                    return (
                      <li key={tt.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTicketId(tt.id);
                            setQuantity(1);
                          }}
                          className={`flex w-full items-center justify-between rounded-lg border p-3 text-left transition-colors ${
                            active
                              ? "border-cyan-400 bg-cyan-500/10"
                              : "border-border hover:border-slate-600"
                          }`}
                        >
                          <div>
                            <div className="font-medium">{tt.name}</div>
                            {tt.remainingStock !== null && (
                              <div className="text-xs text-muted-foreground">
                                Restantes: {tt.remainingStock}
                              </div>
                            )}
                          </div>
                          <span className="font-mono font-semibold">
                            {tt.price_cents === 0 ? "Gratuito" : formatBrlFromCents(tt.price_cents)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>

                {selectedTicket && (
                  <div className="space-y-3 rounded-lg border border-border bg-background/60 p-4 text-sm">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="checkout-qty">Quantidade</Label>
                        <Input
                          id="checkout-qty"
                          type="number"
                          min={1}
                          max={selectedTicket.max_per_order}
                          value={quantity}
                          onChange={(e) =>
                            setQuantity(
                              Math.max(
                                1,
                                Math.min(selectedTicket.max_per_order, Number(e.target.value) || 1),
                              ),
                            )
                          }
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label htmlFor="checkout-coupon">Cupom de desconto</Label>
                        <div className="mt-1 flex gap-2">
                          <Input
                            id="checkout-coupon"
                            value={couponInput}
                            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                            placeholder="EX: VIP10"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={!couponInput.trim() || couponMutation.isPending}
                            onClick={() =>
                              couponMutation.mutate({
                                data: { eventId: data.event.id, code: couponInput.trim() },
                              })
                            }
                          >
                            Aplicar
                          </Button>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1 border-t border-border pt-3 text-xs">
                      <div className="flex justify-between text-muted-foreground">
                        <span>Subtotal ({quantity}x)</span>
                        <span>{formatBrlFromCents(totals.subtotalCents)}</span>
                      </div>
                      {totals.discountCents > 0 && (
                        <div className="flex justify-between text-emerald-400">
                          <span>Desconto ({appliedCoupon?.code})</span>
                          <span>-{formatBrlFromCents(totals.discountCents)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-sm font-semibold text-foreground">
                        <span>Total</span>
                        <span>
                          {totals.totalCents === 0
                            ? "Gratuito"
                            : formatBrlFromCents(totals.totalCents)}
                        </span>
                      </div>
                    </div>

                    {signedIn ? (
                      <form
                        className="space-y-3 border-t border-border pt-3"
                        onSubmit={(e) => {
                          e.preventDefault();
                          setCheckoutFeedback("");
                          checkoutMutation.mutate({
                            data: {
                              eventId: data.event.id,
                              ticketTypeId: selectedTicket.id,
                              quantity,
                              buyerName: buyerName.trim(),
                              buyerEmail: buyerEmail.trim(),
                              participantNames: participantNames.map(
                                (n) => n.trim() || buyerName.trim(),
                              ),
                              ...(appliedCoupon?.valid && appliedCoupon.code
                                ? { couponCode: appliedCoupon.code }
                                : {}),
                            },
                          });
                        }}
                      >
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <Label htmlFor="buyer-name">Nome do comprador *</Label>
                            <Input
                              id="buyer-name"
                              value={buyerName}
                              onChange={(e) => setBuyerName(e.target.value)}
                              required
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label htmlFor="buyer-email">E-mail *</Label>
                            <Input
                              id="buyer-email"
                              type="email"
                              value={buyerEmail}
                              onChange={(e) => setBuyerEmail(e.target.value)}
                              required
                              className="mt-1"
                            />
                          </div>
                        </div>

                        {participantNames.map((pName, idx) => (
                          <div key={idx}>
                            <Label htmlFor={`participant-${idx}`}>Participante {idx + 1} *</Label>
                            <Input
                              id={`participant-${idx}`}
                              value={pName}
                              onChange={(e) => {
                                const next = [...participantNames];
                                next[idx] = e.target.value;
                                setParticipantNames(next);
                              }}
                              required
                              className="mt-1"
                            />
                          </div>
                        ))}

                        {checkoutFeedback && (
                          <p className="rounded border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-200">
                            {checkoutFeedback}
                          </p>
                        )}

                        {issuedResult ? (
                          <div className="space-y-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                            <div className="flex items-center gap-1.5 font-semibold">
                              <CheckCircle2 size={15} />{" "}
                              {issuedResult.status === "paid"
                                ? "Ingresso emitido com sucesso!"
                                : "Pedido criado e aguardando confirmação de pagamento."}
                            </div>
                            {(issuedResult.issued_tokens?.length ?? 0) > 0 && (
                              <ul className="space-y-1 font-mono text-[11px] text-emerald-100">
                                {issuedResult.issued_tokens?.map((token) => (
                                  <li key={token}>Token QR: {token}</li>
                                ))}
                              </ul>
                            )}
                            <Button asChild size="sm" className="w-full">
                              <Link to="/meus-ingressos">Abrir Meus Ingressos (QR Code)</Link>
                            </Button>
                          </div>
                        ) : (
                          <Button
                            type="submit"
                            className="w-full"
                            disabled={checkoutMutation.isPending}
                          >
                            {checkoutMutation.isPending
                              ? "Emitindo ingresso..."
                              : totals.totalCents === 0
                                ? "Emitir ingresso gratuito"
                                : `Finalizar pedido (${formatBrlFromCents(totals.totalCents)})`}
                          </Button>
                        )}
                      </form>
                    ) : (
                      <div className="space-y-2 border-t border-border pt-3">
                        <p className="text-xs text-muted-foreground">
                          Para emitir e guardar seus ingressos com QR Code na carteira, entre ou
                          crie sua conta gratuita de comprador:
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Button asChild size="sm" className="flex-1">
                            <Link
                              to="/auth"
                              search={{
                                mode: "cadastro",
                                perfil: "comprador",
                                redirectTo: redirectBackUrl,
                              }}
                            >
                              Criar conta de comprador
                            </Link>
                          </Button>
                          <Button asChild variant="outline" size="sm" className="flex-1">
                            <Link to="/auth" search={{ redirectTo: redirectBackUrl }}>
                              Já tenho conta
                            </Link>
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>

          <section className="space-y-4 rounded-xl border border-border bg-card p-6">
            <h2 className="font-display text-xl font-semibold">Locais e Programação</h2>
            {data.locations.map((loc) => (
              <div key={loc.id} className="rounded border border-border p-3 text-sm">
                <div className="font-medium">{loc.name}</div>
                <div className="text-xs text-muted-foreground">
                  {loc.city ?? ""} {loc.address_line ? `· ${loc.address_line}` : ""}
                </div>
              </div>
            ))}
            <ul className="space-y-2 text-sm">
              {data.schedules.map((sch) => (
                <li key={sch.id} className="rounded border border-border p-3">
                  <div className="font-medium">{sch.title}</div>
                  <div className="font-mono text-xs text-muted-foreground">
                    {new Date(sch.starts_at).toLocaleString("pt-BR")}
                    {sch.speaker_or_owner ? ` · ${sch.speaker_or_owner}` : ""}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {data.galleries.length > 0 && (
          <section className="space-y-4 rounded-xl border border-border bg-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-display text-xl font-semibold">
                Galerias de Fotos (Busca por Nº de Peito)
              </h2>
              <Input
                value={bibFilter}
                onChange={(e) => setBibFilter(e.target.value)}
                placeholder="Filtrar por nº de peito…"
                className="max-w-xs"
              />
            </div>
            {data.galleries.map((gal) => {
              const filteredAssets = (gal.photo_assets ?? []).filter(
                (a) => !bibFilter.trim() || (a.bib_tag ?? "").includes(bibFilter.trim()),
              );
              return (
                <div key={gal.id} className="space-y-2">
                  <h3 className="font-medium">{gal.title}</h3>
                  <ul className="grid gap-2 text-xs sm:grid-cols-2 md:grid-cols-3">
                    {filteredAssets.map((a) => (
                      <li key={a.id} className="rounded border border-border p-3">
                        <div className="font-medium">{a.title}</div>
                        <div className="text-muted-foreground">
                          {a.bib_tag ? `Peito #${a.bib_tag} · ` : ""}
                          {a.price_cents === 0 ? "Gratuita" : formatBrlFromCents(a.price_cents)}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </section>
        )}
      </section>
    </SiteShell>
  );
}
