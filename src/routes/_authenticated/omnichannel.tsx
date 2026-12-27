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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatBrlFromCents } from "@/modules/finance/schemas";
import { listOrganizations } from "@/lib/organizations.functions";
import {
  createOmnichannelTemplate,
  dispatchOmnichannelMessage,
  generatePredictiveSnapshot,
  getOmnichannelOverview,
} from "@/lib/omnichannel.functions";
import type { OmnichannelChannel, OmnichannelTrigger } from "@/modules/omnichannel/schemas";

const orgsQueryOptions = () =>
  queryOptions({ queryKey: ["organizations"], queryFn: () => listOrganizations(), retry: false });

export const Route = createFileRoute("/_authenticated/omnichannel")({
  validateSearch: z.object({ org: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(orgsQueryOptions()),
  head: () => ({
    meta: [{ title: "Omnichannel & BI Preditivo — EVORA" }, { name: "robots", content: "noindex" }],
  }),
  component: OmnichannelPage,
});

function OmnichannelPage() {
  const { data: organizations } = useSuspenseQuery(orgsQueryOptions());
  const { org } = Route.useSearch();
  const queryClient = useQueryClient();

  const selectedOrg =
    organizations.find((item) => item.id === org) ??
    (organizations.length === 1 ? organizations[0] : undefined);

  const fetchOverview = useServerFn(getOmnichannelOverview);
  const createTemplateFn = useServerFn(createOmnichannelTemplate);
  const dispatchFn = useServerFn(dispatchOmnichannelMessage);
  const forecastFn = useServerFn(generatePredictiveSnapshot);

  const overviewQuery = useQuery({
    queryKey: ["org-omnichannel", selectedOrg?.id],
    queryFn: () => fetchOverview({ data: { organizationId: selectedOrg!.id } }),
    enabled: Boolean(selectedOrg?.id),
    retry: false,
  });

  const [channel, setChannel] = useState<OmnichannelChannel>("whatsapp");
  const [triggerEvent, setTriggerEvent] = useState<OmnichannelTrigger>("ticket_purchased");
  const [templateName, setTemplateName] = useState("");
  const [bodyTemplate, setBodyTemplate] = useState(
    "Olá {{nome}}, seu ingresso para {{evento}} está confirmado!",
  );
  const [recipientContact, setRecipientContact] = useState("");
  const [selectedEventId, setSelectedEventId] = useState("");
  const [horizonDays, setHorizonDays] = useState("14");
  const [feedback, setFeedback] = useState("");

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["org-omnichannel", selectedOrg?.id] });
  };

  const templateMutation = useMutation({
    mutationFn: createTemplateFn,
    onSuccess: async () => {
      setFeedback("Template Omnichannel salvo com sucesso.");
      setTemplateName("");
      await refresh();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao salvar template."),
  });

  const dispatchMutation = useMutation({
    mutationFn: dispatchFn,
    onSuccess: async (row) => {
      setFeedback(
        row.status === "provider_unconfigured"
          ? `Disparo registrado com status "${row.status}": configure o provedor no servidor para envio externo.`
          : `Disparo enfileirado (${row.id.slice(0, 8)}).`,
      );
      setRecipientContact("");
      await refresh();
    },
    onError: (err) =>
      setFeedback(err instanceof Error ? err.message : "Erro ao disparar mensagem."),
  });

  const forecastMutation = useMutation({
    mutationFn: forecastFn,
    onSuccess: async () => {
      setFeedback("Snapshot preditivo de demanda e break-even calculado.");
      await refresh();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao gerar previsão."),
  });

  const overview = overviewQuery.data;

  return (
    <SiteShell>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-50">
              Omnichannel &amp; BI Preditivo
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Templates transacionais (WhatsApp, E-mail, SMS, Push) e projeção determinística de
              demanda e margem de break-even.
            </p>
          </div>
          {organizations.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {organizations.map((item) => (
                <Link
                  key={item.id}
                  to="/omnichannel"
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

        <OrgNav active="omnichannel" organizationId={selectedOrg?.id} />

        {!selectedOrg ? (
          <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-300">
            Selecione ou crie uma organização em{" "}
            <Link to="/organizacoes" className="text-cyan-400 underline">
              Visão 360° &amp; Org
            </Link>{" "}
            para acessar o Omnichannel e BI Preditivo.
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {feedback && (
              <p className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs text-cyan-200">
                {feedback}
              </p>
            )}

            <div className="grid gap-6 lg:grid-cols-2">
              <form
                className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-6"
                onSubmit={(e) => {
                  e.preventDefault();
                  setFeedback("");
                  templateMutation.mutate({
                    data: {
                      organizationId: selectedOrg.id,
                      channel,
                      triggerEvent,
                      templateName,
                      bodyTemplate,
                      active: true,
                    },
                  });
                }}
              >
                <h2 className="font-display text-lg font-semibold text-slate-100">
                  Novo Template Omnichannel
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="omni-channel">Canal</Label>
                    <select
                      id="omni-channel"
                      value={channel}
                      onChange={(e) => setChannel(e.target.value as OmnichannelChannel)}
                      className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                    >
                      <option value="whatsapp">WhatsApp</option>
                      <option value="email">E-mail</option>
                      <option value="sms">SMS</option>
                      <option value="push">Push</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="omni-trigger">Gatilho</Label>
                    <select
                      id="omni-trigger"
                      value={triggerEvent}
                      onChange={(e) => setTriggerEvent(e.target.value as OmnichannelTrigger)}
                      className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                    >
                      <option value="ticket_purchased">Compra de Ingresso</option>
                      <option value="event_reminder_24h">Lembrete 24h</option>
                      <option value="sponsorship_due">Cobrança de Patrocínio</option>
                      <option value="checkin_confirmed">Check-in Confirmado</option>
                      <option value="custom_campaign">Campanha Customizada</option>
                    </select>
                  </div>
                </div>
                <div>
                  <Label htmlFor="omni-name">Nome do Template</Label>
                  <Input
                    id="omni-name"
                    value={templateName}
                    onChange={(e) => setTemplateName(e.target.value)}
                    placeholder="Confirmação VIP WhatsApp"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="omni-body">
                    Mensagem (variáveis: {"{{nome}}"}, {"{{evento}}"})
                  </Label>
                  <textarea
                    id="omni-body"
                    rows={3}
                    value={bodyTemplate}
                    onChange={(e) => setBodyTemplate(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" disabled={templateMutation.isPending}>
                    {templateMutation.isPending ? "Salvando..." : "Salvar Template"}
                  </Button>
                  <div className="flex flex-1 items-center gap-2">
                    <Input
                      value={recipientContact}
                      onChange={(e) => setRecipientContact(e.target.value)}
                      placeholder="+5511999999999 ou email@dominio.com"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      disabled={!recipientContact.trim() || dispatchMutation.isPending}
                      onClick={() =>
                        dispatchMutation.mutate({
                          data: {
                            organizationId: selectedOrg.id,
                            eventId: selectedEventId || null,
                            channel,
                            recipientContact,
                            bodyTemplate,
                            variables: { nome: "Participante", evento: selectedOrg.name },
                          },
                        })
                      }
                    >
                      Disparar Teste
                    </Button>
                  </div>
                </div>
              </form>

              <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-6">
                <h2 className="font-display text-lg font-semibold text-slate-100">
                  BI Preditivo — Demanda &amp; Break-even
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="bi-event">Evento (opcional)</Label>
                    <select
                      id="bi-event"
                      value={selectedEventId}
                      onChange={(e) => setSelectedEventId(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                    >
                      <option value="">Toda a organização</option>
                      {(overview?.events ?? []).map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="bi-horizon">Horizonte (dias)</Label>
                    <Input
                      id="bi-horizon"
                      type="number"
                      min={1}
                      max={365}
                      value={horizonDays}
                      onChange={(e) => setHorizonDays(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                </div>
                <Button
                  type="button"
                  disabled={forecastMutation.isPending}
                  onClick={() =>
                    forecastMutation.mutate({
                      data: {
                        organizationId: selectedOrg.id,
                        eventId: selectedEventId || null,
                        forecastHorizonDays: Number(horizonDays) || 14,
                      },
                    })
                  }
                >
                  {forecastMutation.isPending ? "Calculando..." : "Gerar Previsão Preditiva"}
                </Button>

                <div className="space-y-3 pt-2">
                  {(overview?.snapshots ?? []).slice(0, 3).map((snap) => (
                    <div
                      key={snap.id}
                      className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-100">
                          Projeção ({snap.forecast_horizon_days}d): {snap.projected_tickets}{" "}
                          ingressos · {formatBrlFromCents(snap.projected_revenue_cents)}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            snap.margin_alert_level === "critical"
                              ? "bg-red-500/20 text-red-300"
                              : snap.margin_alert_level === "attention"
                                ? "bg-amber-500/20 text-amber-300"
                                : "bg-emerald-500/20 text-emerald-300"
                          }`}
                        >
                          {snap.margin_alert_level}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-400">{snap.recommendation}</p>
                    </div>
                  ))}
                  {(overview?.snapshots ?? []).length === 0 && (
                    <p className="text-xs text-slate-400">
                      Nenhuma previsão gerada ainda. Clique em &ldquo;Gerar Previsão
                      Preditiva&rdquo;.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
              <h2 className="font-display text-base font-semibold text-slate-100">
                Histórico Recente de Disparos ({overview?.dispatches.length ?? 0})
              </h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="py-2 pr-4">Canal</th>
                      <th className="py-2 pr-4">Destinatário</th>
                      <th className="py-2 pr-4">Prévia</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(overview?.dispatches ?? []).map((item) => (
                      <tr key={item.id} className="border-b border-slate-800/60">
                        <td className="py-2 pr-4 font-medium uppercase">{item.channel}</td>
                        <td className="py-2 pr-4">{item.recipient_contact}</td>
                        <td className="py-2 pr-4 text-slate-400">{item.rendered_preview}</td>
                        <td className="py-2">
                          <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px]">
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {(overview?.dispatches ?? []).length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-4 text-center text-slate-500">
                          Nenhum disparo registrado até o momento.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </SiteShell>
  );
}
