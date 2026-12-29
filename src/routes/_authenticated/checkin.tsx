import { createFileRoute, Link } from "@tanstack/react-router";
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { SiteShell } from "@/components/brand/site-shell";
import { OrgNav } from "@/components/layout/org-nav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  downloadEventCheckinRoster,
  getFieldCheckinContext,
  syncOfflineCheckinBatch,
} from "@/lib/checkin.functions";
import { listOrganizations } from "@/lib/organizations.functions";
import { performTicketCheckin } from "@/lib/tickets.functions";
import {
  clearOfflineQueue,
  loadOfflineQueue,
  loadOfflineRoster,
  saveOfflineQueue,
  saveOfflineRoster,
} from "@/modules/checkin/idb-store";
import {
  evaluateOfflineCheckin,
  hashQrTokenHex,
  type OfflineCheckinQueueItem,
  type OfflineRosterEntry,
} from "@/modules/checkin/offline";

const orgsQueryOptions = () =>
  queryOptions({ queryKey: ["organizations"], queryFn: () => listOrganizations(), retry: false });

export const Route = createFileRoute("/_authenticated/checkin")({
  validateSearch: z.object({ org: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(orgsQueryOptions()),
  head: () => ({
    meta: [
      { title: "Check-in em Campo (Online/Offline) — EVORA" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: FieldCheckinPage,
});

function FieldCheckinPage() {
  const { data: organizations } = useSuspenseQuery(orgsQueryOptions());
  const { org } = Route.useSearch();
  const queryClient = useQueryClient();

  const selectedOrg =
    organizations.find((item) => item.id === org) ??
    (organizations.length === 1 ? organizations[0] : undefined);

  const [selectedEventId, setSelectedEventId] = useState("");
  const [deviceLabel, setDeviceLabel] = useState("portaria-principal");
  const [offlineMode, setOfflineMode] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [feedback, setFeedback] = useState("");
  const [roster, setRoster] = useState<OfflineRosterEntry[]>([]);
  const [pendingQueue, setPendingQueue] = useState<OfflineCheckinQueueItem[]>([]);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    if (!selectedEventId) return;
    let cancelled = false;
    void Promise.all([loadOfflineRoster(selectedEventId), loadOfflineQueue(selectedEventId)]).then(
      ([savedRoster, savedQueue]) => {
        if (!cancelled) {
          setRoster(savedRoster);
          setPendingQueue(savedQueue);
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [selectedEventId]);

  const fetchCtx = useServerFn(getFieldCheckinContext);
  const downloadRosterFn = useServerFn(downloadEventCheckinRoster);
  const onlineCheckinFn = useServerFn(performTicketCheckin);
  const syncBatchFn = useServerFn(syncOfflineCheckinBatch);

  const ctxQuery = useQuery({
    queryKey: ["field-checkin", selectedOrg?.id],
    queryFn: () => fetchCtx({ data: { organizationId: selectedOrg!.id } }),
    enabled: Boolean(selectedOrg?.id),
    retry: false,
  });

  const activeEventId = selectedEventId || ctxQuery.data?.events[0]?.id || "";

  const rosterMutation = useMutation({
    mutationFn: downloadRosterFn,
    onSuccess: async (data) => {
      setRoster(data);
      if (activeEventId) {
        await saveOfflineRoster(activeEventId, data);
      }
      setFeedback(`Roster sincronizado em IndexedDB: ${data.length} ingresso(s) em cache.`);
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao baixar roster."),
  });

  const syncMutation = useMutation({
    mutationFn: syncBatchFn,
    onSuccess: async (res) => {
      setPendingQueue([]);
      if (activeEventId) {
        await clearOfflineQueue(activeEventId);
      }
      setFeedback(
        `Sincronização concluída: ${res.accepted_count} aceito(s), ${res.duplicate_count} duplicado(s), ${res.invalid_count} inválido(s).`,
      );
      await queryClient.invalidateQueries({ queryKey: ["field-checkin", selectedOrg?.id] });
    },
    onError: (err) =>
      setFeedback(err instanceof Error ? err.message : "Erro ao sincronizar fila offline."),
  });

  async function handleScan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg || !activeEventId) return;
    const form = e.currentTarget;
    const token = String(new FormData(form).get("qrToken") ?? "").trim();
    if (token.length < 8) {
      setFeedback("Token QR inválido.");
      return;
    }

    if (offlineMode || !isOnline) {
      const hashHex = await hashQrTokenHex(token);
      const evaluation = evaluateOfflineCheckin(roster, pendingQueue, hashHex);
      if (evaluation.result === "accepted_offline") {
        const nextQueue = [
          ...pendingQueue,
          { qr_token: token, token_hash_hex: hashHex, scanned_at: new Date().toISOString() },
        ];
        setPendingQueue(nextQueue);
        await saveOfflineQueue(activeEventId, nextQueue);
        setFeedback(
          `OFFLINE ACEITO: ${evaluation.participantName} (${evaluation.ticketTypeName}). Pendente de sincronização.`,
        );
      } else {
        setFeedback(
          `OFFLINE BLOQUEADO (${evaluation.result}): ${evaluation.participantName ?? "Token desconhecido"}`,
        );
      }
      form.reset();
      return;
    }

    try {
      const res = await onlineCheckinFn({
        data: {
          organizationId: selectedOrg.id,
          eventId: activeEventId,
          qrToken: token,
          deviceLabel,
        },
      });
      setFeedback(
        `ONLINE ${res.result.toUpperCase()}${res.participant_name ? ` — ${res.participant_name}` : ""}`,
      );
      form.reset();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Falha no check-in online.");
    }
  }

  return (
    <SiteShell>
      <section className="section-wrap space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="eyebrow">EVORA TICKETS · CREDENCIAMENTO EM CAMPO</div>
            <h1 className="mt-3 font-display text-3xl font-semibold">
              {selectedOrg ? `Check-in · ${selectedOrg.name}` : "Check-in em Campo"}
            </h1>
          </div>
          <span
            className={`rounded-full px-3 py-1 font-mono text-xs ${
              isOnline ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-500/15 text-amber-400"
            }`}
          >
            Rede: {isOnline ? "ONLINE" : "OFFLINE"}
          </span>
        </div>

        <OrgNav
          organizationId={selectedOrg?.id}
          organizationName={selectedOrg?.name}
          active="checkin"
        />

        <aside className="notice">
          Limitação técnica documentada: múltiplos dispositivos operando simultaneamente sem conexão
          com a internet não conseguem bloquear reutilização entre si em tempo real. Ao reconectar,
          a sincronização em lote registra conflitos e duplicidades em `checkin_sync_logs`.
        </aside>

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
        ) : (
          <div className="grid gap-8 lg:grid-cols-2">
            <section className="space-y-4 rounded-lg border border-border bg-card p-5">
              <h2 className="font-display text-xl font-semibold">Leitura e Portaria</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={activeEventId}
                  onChange={(e) => setSelectedEventId(e.target.value)}
                  className="h-10 rounded-md border border-input bg-background px-2 text-sm"
                >
                  {(ctxQuery.data?.events ?? []).map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))}
                </select>
                <Input
                  value={deviceLabel}
                  onChange={(e) => setDeviceLabel(e.target.value)}
                  placeholder="Nome da portaria/dispositivo"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  size="sm"
                  variant={offlineMode ? "default" : "outline"}
                  onClick={() => setOfflineMode(!offlineMode)}
                >
                  Modo: {offlineMode ? "Offline (Cache Local)" : "Online (Tempo Real)"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!activeEventId || rosterMutation.isPending}
                  onClick={() =>
                    rosterMutation.mutate({
                      data: { organizationId: selectedOrg.id, eventId: activeEventId },
                    })
                  }
                >
                  Baixar Roster Offline ({roster.length})
                </Button>
                {pendingQueue.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    disabled={!isOnline || syncMutation.isPending}
                    onClick={() =>
                      syncMutation.mutate({
                        data: {
                          organizationId: selectedOrg.id,
                          eventId: activeEventId,
                          deviceLabel,
                          entries: pendingQueue.map((q) => ({
                            qr_token: q.qr_token,
                            scanned_at: q.scanned_at,
                          })),
                        },
                      })
                    }
                  >
                    Sincronizar Pendentes ({pendingQueue.length})
                  </Button>
                )}
              </div>

              <form onSubmit={handleScan} className="space-y-3 border-t border-border pt-4">
                <Input name="qrToken" placeholder="Leia ou cole o token do QR Code *" required />
                <Button type="submit" className="w-full">
                  {offlineMode || !isOnline ? "Validar Offline" : "Validar Check-in Online"}
                </Button>
              </form>
            </section>

            <section className="space-y-4 rounded-lg border border-border bg-card p-5">
              <h2 className="font-display text-xl font-semibold">
                Dispositivos e Histórico de Sincronização
              </h2>
              <ul className="space-y-2 text-xs font-mono">
                {(ctxQuery.data?.syncLogs ?? []).map((log) => (
                  <li key={log.id} className="rounded border border-border p-2">
                    {log.synced_at} · {log.events?.title ?? "Evento"} · Total: {log.total_submitted}{" "}
                    (Aceitos: {log.accepted_count}, Dupl: {log.duplicate_count}, Inv:{" "}
                    {log.invalid_count})
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </section>
    </SiteShell>
  );
}
