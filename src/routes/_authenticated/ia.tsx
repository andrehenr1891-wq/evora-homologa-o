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
import { listOrganizations } from "@/lib/organizations.functions";
import {
  createAutomationRule,
  getAiAndAutomationsOverview,
  runEventAiAnalysis,
  toggleAutomationRule,
} from "@/lib/ai.functions";
import {
  AUTOMATION_TRIGGERS,
  AUTOMATION_TRIGGER_LABELS,
  createAutomationRuleSchema,
  runAiAssistantSchema,
} from "@/modules/ai/schemas";

const orgsQueryOptions = () =>
  queryOptions({ queryKey: ["organizations"], queryFn: () => listOrganizations(), retry: false });

export const Route = createFileRoute("/_authenticated/ia")({
  validateSearch: z.object({ org: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(orgsQueryOptions()),
  head: () => ({
    meta: [{ title: "IA & Automações — EVORA" }, { name: "robots", content: "noindex" }],
  }),
  component: AiAutomationsPage,
});

function AiAutomationsPage() {
  const { data: organizations } = useSuspenseQuery(orgsQueryOptions());
  const { org } = Route.useSearch();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState("");
  const [consent, setConsent] = useState(false);
  const [recommendations, setRecommendations] = useState<string[]>([]);

  const selectedOrg =
    organizations.find((item) => item.id === org) ??
    (organizations.length === 1 ? organizations[0] : undefined);

  const fetchOverview = useServerFn(getAiAndAutomationsOverview);
  const runAiFn = useServerFn(runEventAiAnalysis);
  const createRuleFn = useServerFn(createAutomationRule);
  const toggleRuleFn = useServerFn(toggleAutomationRule);

  const overviewQuery = useQuery({
    queryKey: ["ai-overview", selectedOrg?.id],
    queryFn: () => fetchOverview({ data: { organizationId: selectedOrg!.id } }),
    enabled: Boolean(selectedOrg?.id),
    retry: false,
  });

  const invalidateAll = () =>
    queryClient.invalidateQueries({ queryKey: ["ai-overview", selectedOrg?.id] });

  const aiMutation = useMutation({
    mutationFn: runAiFn,
    onSuccess: async (res) => {
      setRecommendations(res.recommendations);
      setFeedback(
        res.externalProviderConfigured
          ? `Análise concluída para ${res.eventTitle}.`
          : `Análise determinística local concluída para ${res.eventTitle} (provedor externo de IA aguarda credencial no servidor).`,
      );
      await invalidateAll();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao executar análise."),
  });

  const ruleMutation = useMutation({
    mutationFn: createRuleFn,
    onSuccess: async () => {
      setFeedback("Regra de automação criada.");
      await invalidateAll();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao criar regra."),
  });

  const toggleMutation = useMutation({
    mutationFn: toggleRuleFn,
    onSuccess: async () => {
      await invalidateAll();
    },
  });

  const overview = overviewQuery.data;

  function handleAiSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg) return;
    const fd = new FormData(e.currentTarget);
    const parsed = runAiAssistantSchema.safeParse({
      organizationId: selectedOrg.id,
      eventId: String(fd.get("eventId") ?? ""),
      actionType: String(fd.get("actionType") ?? "planning_review"),
      consentConfirmed: consent,
    });
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Verifique os campos.");
      return;
    }
    aiMutation.mutate({ data: parsed.data });
  }

  function handleRuleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const rawEvent = String(fd.get("eventId") ?? "").trim();
    const candidate: Record<string, unknown> = {
      organizationId: selectedOrg.id,
      name: String(fd.get("name") ?? "").trim(),
      triggerType: String(fd.get("triggerType") ?? "budget_threshold"),
      thresholdValue: Number(fd.get("thresholdValue") ?? 80),
    };
    if (rawEvent) candidate["eventId"] = rawEvent;

    const parsed = createAutomationRuleSchema.safeParse(candidate);
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Regra inválida.");
      return;
    }
    ruleMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  return (
    <SiteShell>
      <section className="section-wrap space-y-8">
        <div>
          <div className="eyebrow">EVORA IA · ASSISTENTE & AUTOMAÇÕES</div>
          <h1 className="mt-3 font-display text-3xl font-semibold">
            {selectedOrg ? `IA e Automações · ${selectedOrg.name}` : "IA & Automações"}
          </h1>
        </div>

        <OrgNav organizationId={selectedOrg?.id} organizationName={selectedOrg?.name} active="ia" />

        <aside className="notice">
          Credenciais de provedores de IA ficam exclusivamente no servidor. Nenhuma decisão crítica
          é aplicada sem aprovação humana, e dados pessoais não são enviados sem consentimento.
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
        ) : overviewQuery.isLoading ? (
          <p className="text-sm text-muted-foreground">Carregando…</p>
        ) : (
          overview && (
            <div className="grid gap-8 lg:grid-cols-2">
              <section className="space-y-4 rounded-lg border border-border bg-card p-5">
                <h2 className="font-display text-xl font-semibold">
                  Assistente de Planejamento & Orçamento
                </h2>
                <p className="text-xs text-muted-foreground">
                  Provedor externo:{" "}
                  {overview.externalProviderConfigured
                    ? "Configurado no servidor"
                    : "Pendente de credencial (executando análise determinística local)"}
                </p>

                <form onSubmit={handleAiSubmit} className="space-y-3">
                  <select
                    name="eventId"
                    required
                    className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                  >
                    <option value="">Selecione o evento *</option>
                    {overview.events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.title}
                      </option>
                    ))}
                  </select>
                  <select
                    name="actionType"
                    defaultValue="planning_review"
                    className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                  >
                    <option value="planning_review">Revisão de planejamento</option>
                    <option value="budget_analysis">Análise de orçamento</option>
                    <option value="executive_summary">Resumo executivo</option>
                  </select>
                  <label className="flex items-start gap-2 text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>
                      Confirmo o consentimento para análise operacional dos dados agregados deste
                      evento, mantendo aprovação humana obrigatória.
                    </span>
                  </label>
                  <Button type="submit" size="sm" disabled={aiMutation.isPending}>
                    {aiMutation.isPending ? "Analisando…" : "Executar análise"}
                  </Button>
                </form>

                {recommendations.length > 0 && (
                  <ul className="space-y-2 border-t border-border pt-4 text-sm">
                    {recommendations.map((rec) => (
                      <li key={rec} className="rounded border border-border p-3">
                        {rec}
                      </li>
                    ))}
                  </ul>
                )}

                <h3 className="pt-4 text-sm font-medium">Histórico de uso (`ai_usage_logs`)</h3>
                <ul className="space-y-1 text-xs font-mono">
                  {overview.logs.map((log) => (
                    <li key={log.id} className="rounded border border-border p-2">
                      {log.created_at} · {log.provider} · {log.action_type} · {log.status}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="space-y-4 rounded-lg border border-border bg-card p-5">
                <h2 className="font-display text-xl font-semibold">Regras de Automação</h2>
                {overview.canManage && (
                  <form onSubmit={handleRuleSubmit} className="space-y-2">
                    <Input name="name" placeholder="Nome da regra *" required />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        name="triggerType"
                        defaultValue="budget_threshold"
                        className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                      >
                        {AUTOMATION_TRIGGERS.map((tr) => (
                          <option key={tr} value={tr}>
                            {AUTOMATION_TRIGGER_LABELS[tr]}
                          </option>
                        ))}
                      </select>
                      <Input
                        name="thresholdValue"
                        type="number"
                        min="0"
                        defaultValue="80"
                        placeholder="Limiar"
                      />
                    </div>
                    <select
                      name="eventId"
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    >
                      <option value="">Todos os eventos</option>
                      {overview.events.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.title}
                        </option>
                      ))}
                    </select>
                    <Button type="submit" size="sm" variant="outline">
                      Criar automação
                    </Button>
                  </form>
                )}

                <ul className="space-y-2 border-t border-border pt-4 text-sm">
                  {overview.rules.map((rule) => (
                    <li
                      key={rule.id}
                      className="flex items-center justify-between gap-2 rounded border border-border p-2"
                    >
                      <div>
                        <div className="font-medium">{rule.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {AUTOMATION_TRIGGER_LABELS[
                            rule.trigger_type as (typeof AUTOMATION_TRIGGERS)[number]
                          ] ?? rule.trigger_type}{" "}
                          (limiar: {rule.threshold_value})
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          toggleMutation.mutate({ data: { id: rule.id, active: !rule.active } })
                        }
                      >
                        {rule.active ? "Ativa" : "Pausada"}
                      </Button>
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
