import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { SiteShell } from "@/components/brand/site-shell";
import { OrgNav } from "@/components/layout/org-nav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { QrBadge } from "@/components/ui/qr-badge";
import { formatBrlFromCents } from "@/modules/finance/schemas";
import { listMyTicketsWallet, transferMyTicket } from "@/lib/portal.functions";
import { transferTicketSchema } from "@/modules/portal/schemas";

const walletOptions = () =>
  queryOptions({
    queryKey: ["my-tickets-wallet"],
    queryFn: () => listMyTicketsWallet(),
    retry: false,
  });

export const Route = createFileRoute("/_authenticated/meus-ingressos")({
  loader: ({ context }) => context.queryClient.ensureQueryData(walletOptions()),
  head: () => ({
    meta: [{ title: "Meus Ingressos — EVORA" }, { name: "robots", content: "noindex" }],
  }),
  component: MyTicketsWalletPage,
});

function MyTicketsWalletPage() {
  const { data: orders } = useSuspenseQuery(walletOptions());
  const queryClient = useQueryClient();
  const transferFn = useServerFn(transferMyTicket);
  const [feedback, setFeedback] = useState("");

  const transferMutation = useMutation({
    mutationFn: transferFn,
    onSuccess: async () => {
      setFeedback("Titularidade transferida e registrada na auditoria.");
      await queryClient.invalidateQueries({ queryKey: ["my-tickets-wallet"] });
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao transferir."),
  });

  return (
    <SiteShell>
      <section className="section-wrap space-y-8">
        <div>
          <div className="eyebrow">CARTEIRA DO PARTICIPANTE · EVORA</div>
          <h1 className="mt-3 font-display text-3xl font-semibold">Meus Ingressos e Pedidos</h1>
        </div>

        <OrgNav active="meus-ingressos" />

        {feedback && (
          <p role="status" className="text-sm font-medium">
            {feedback}
          </p>
        )}

        {orders.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Você ainda não possui pedidos registrados nesta conta.{" "}
            <Link to="/e" className="underline">
              Explorar eventos públicos
            </Link>
            .
          </p>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => (
              <article
                key={order.id}
                className="space-y-4 rounded-xl border border-border bg-card p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-semibold">
                      {order.events?.title ?? "Evento"}
                    </h2>
                    <div className="font-mono text-xs text-muted-foreground">
                      Pedido {order.id.slice(0, 8)} · {order.status} ·{" "}
                      {formatBrlFromCents(order.total_cents)}
                    </div>
                  </div>
                  {order.events?.slug && (
                    <Button asChild size="sm" variant="outline">
                      <Link to="/e/$slug" params={{ slug: order.events.slug }}>
                        Ver página do evento
                      </Link>
                    </Button>
                  )}
                </div>

                <ul className="space-y-3 text-sm">
                  {(order.tickets ?? []).map((ticket) => (
                    <li key={ticket.id} className="space-y-2 rounded border border-border p-3">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <div className="font-medium">
                            {ticket.participant_name} ({ticket.ticket_types?.name ?? "Ingresso"})
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {ticket.participant_email ?? "-"} · Status: {ticket.status}
                          </div>
                          <div className="mt-1 font-mono text-[11px] text-muted-foreground">
                            ID: {ticket.id.slice(0, 8)}
                          </div>
                        </div>
                        {(ticket.status === "issued" || ticket.status === "valid") && (
                          <QrBadge
                            value={`evora:ticket:${ticket.id}`}
                            label={ticket.participant_name}
                            size={96}
                          />
                        )}
                      </div>

                      {ticket.status === "issued" && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const fd = new FormData(e.currentTarget);
                            const parsed = transferTicketSchema.safeParse({
                              ticketId: ticket.id,
                              participantName: String(fd.get("name") ?? "").trim(),
                              participantEmail: String(fd.get("email") ?? "").trim(),
                            });
                            if (!parsed.success) {
                              setFeedback(parsed.error.issues[0]?.message ?? "Dados inválidos.");
                              return;
                            }
                            transferMutation.mutate({ data: parsed.data });
                          }}
                          className="flex flex-wrap gap-2 pt-2"
                        >
                          <Input
                            name="name"
                            placeholder="Novo titular *"
                            className="h-8 flex-1 text-xs"
                            required
                          />
                          <Input
                            name="email"
                            type="email"
                            placeholder="E-mail novo titular *"
                            className="h-8 flex-1 text-xs"
                            required
                          />
                          <Button type="submit" size="sm" variant="outline" className="h-8 text-xs">
                            Transferir titularidade
                          </Button>
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        )}
      </section>
    </SiteShell>
  );
}
