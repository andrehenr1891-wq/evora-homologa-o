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
import { Label } from "@/components/ui/label";
import {
  addBudgetItem,
  approveBudget,
  createBudget,
  createFinancialAccount,
  createFinancialTransaction,
  getFinanceOverview,
  updateFinancialTransactionStatus,
} from "@/lib/finance.functions";
import { listOrganizations } from "@/lib/organizations.functions";
import {
  ACCOUNT_TYPES,
  BUDGET_CATEGORIES,
  BUDGET_CATEGORY_LABELS,
  REVENUE_BUCKETS,
  REVENUE_BUCKET_LABELS,
  TRANSACTION_DIRECTIONS,
  computeBudgetTotals,
  createBudgetItemSchema,
  createBudgetSchema,
  createFinancialAccountSchema,
  createFinancialTransactionSchema,
  formatBrlFromCents,
} from "@/modules/finance/schemas";

const orgsQueryOptions = () =>
  queryOptions({ queryKey: ["organizations"], queryFn: () => listOrganizations(), retry: false });

export const Route = createFileRoute("/_authenticated/financeiro")({
  validateSearch: z.object({ org: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(orgsQueryOptions()),
  head: () => ({
    meta: [{ title: "Financeiro & Orçamentos — EVORA" }, { name: "robots", content: "noindex" }],
  }),
  component: FinancePage,
});

function FinancePage() {
  const { data: organizations } = useSuspenseQuery(orgsQueryOptions());
  const { org } = Route.useSearch();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState("");
  const [selectedBudgetId, setSelectedBudgetId] = useState("");
  const [itemCategory, setItemCategory] = useState<(typeof BUDGET_CATEGORIES)[number]>("structure");
  const [txDirection, setTxDirection] =
    useState<(typeof TRANSACTION_DIRECTIONS)[number]>("outflow");
  const [txBucket, setTxBucket] = useState<(typeof REVENUE_BUCKETS)[number]>("operational_expense");

  const selectedOrg =
    organizations.find((item) => item.id === org) ??
    (organizations.length === 1 ? organizations[0] : undefined);

  const fetchOverview = useServerFn(getFinanceOverview);
  const createBudgetFn = useServerFn(createBudget);
  const approveBudgetFn = useServerFn(approveBudget);
  const addItemFn = useServerFn(addBudgetItem);
  const createAccountFn = useServerFn(createFinancialAccount);
  const createTxFn = useServerFn(createFinancialTransaction);
  const updateTxStatusFn = useServerFn(updateFinancialTransactionStatus);

  const overviewQuery = useQuery({
    queryKey: ["finance-overview", selectedOrg?.id],
    queryFn: () => fetchOverview({ data: { organizationId: selectedOrg!.id } }),
    enabled: Boolean(selectedOrg?.id),
    retry: false,
  });

  const invalidateFinance = () =>
    queryClient.invalidateQueries({ queryKey: ["finance-overview", selectedOrg?.id] });

  const budgetMutation = useMutation({
    mutationFn: createBudgetFn,
    onSuccess: async (res) => {
      setSelectedBudgetId(res.id);
      setFeedback("Orçamento criado.");
      await invalidateFinance();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao criar orçamento."),
  });

  const approveMutation = useMutation({
    mutationFn: approveBudgetFn,
    onSuccess: async () => {
      setFeedback("Orçamento aprovado.");
      await invalidateFinance();
    },
    onError: (err) =>
      setFeedback(err instanceof Error ? err.message : "Erro ao aprovar orçamento."),
  });

  const itemMutation = useMutation({
    mutationFn: addItemFn,
    onSuccess: async () => {
      setFeedback("Item adicionado ao orçamento.");
      await invalidateFinance();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao adicionar item."),
  });

  const accountMutation = useMutation({
    mutationFn: createAccountFn,
    onSuccess: async () => {
      setFeedback("Conta financeira criada.");
      await invalidateFinance();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao criar conta."),
  });

  const txMutation = useMutation({
    mutationFn: createTxFn,
    onSuccess: async () => {
      setFeedback("Lançamento financeiro registrado.");
      await invalidateFinance();
    },
    onError: (err) =>
      setFeedback(err instanceof Error ? err.message : "Erro ao registrar lançamento."),
  });

  const txStatusMutation = useMutation({
    mutationFn: updateTxStatusFn,
    onSuccess: async () => {
      setFeedback("Status do lançamento atualizado.");
      await invalidateFinance();
    },
    onError: (err) =>
      setFeedback(err instanceof Error ? err.message : "Erro ao atualizar lançamento."),
  });

  const overview = overviewQuery.data;
  const activeBudget =
    overview?.budgets.find((b) => b.id === selectedBudgetId) ?? overview?.budgets[0];

  function handleCreateBudget(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const parsed = createBudgetSchema.safeParse({
      organizationId: selectedOrg.id,
      eventId: String(fd.get("eventId") ?? ""),
      title: String(fd.get("title") ?? "").trim(),
      taxRateBps: Math.round(Number(fd.get("taxPercent") ?? 0) * 100),
    });
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Dados de orçamento inválidos.");
      return;
    }
    budgetMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  function handleAddItem(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg || !activeBudget) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const parsed = createBudgetItemSchema.safeParse({
      organizationId: selectedOrg.id,
      budgetId: activeBudget.id,
      category: itemCategory,
      description: String(fd.get("description") ?? "").trim(),
      quantity: Number(fd.get("quantity") ?? 1),
      unitCostCents: Math.round(Number(fd.get("unitCostBrl") ?? 0) * 100),
      actualCostCents: Math.round(Number(fd.get("actualCostBrl") ?? 0) * 100),
    });
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Item inválido.");
      return;
    }
    itemMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  function handleCreateAccount(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const parsed = createFinancialAccountSchema.safeParse({
      organizationId: selectedOrg.id,
      name: String(fd.get("name") ?? "").trim(),
      accountType: String(fd.get("accountType") ?? "checking"),
    });
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Conta inválida.");
      return;
    }
    accountMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  function handleCreateTransaction(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const rawEventId = String(fd.get("eventId") ?? "").trim();
    const rawCostCenter = String(fd.get("costCenter") ?? "").trim();
    const candidate: Record<string, unknown> = {
      organizationId: selectedOrg.id,
      accountId: String(fd.get("accountId") ?? ""),
      direction: txDirection,
      revenueBucket: txBucket,
      category: String(fd.get("category") ?? "").trim(),
      description: String(fd.get("description") ?? "").trim(),
      amountCents: Math.round(Number(fd.get("amountBrl") ?? 0) * 100),
      status: String(fd.get("status") ?? "pending"),
      dueDate: String(fd.get("dueDate") ?? ""),
    };
    if (rawEventId) candidate["eventId"] = rawEventId;
    if (rawCostCenter) candidate["costCenter"] = rawCostCenter;

    const parsed = createFinancialTransactionSchema.safeParse(candidate);
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Lançamento inválido.");
      return;
    }
    txMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  function exportCsv() {
    if (!overview) return;
    const header = "data,tipo,bucket,categoria,centro_custo,descricao,valor_brl,status";
    const rows = overview.transactions.map((tx) =>
      [
        tx.due_date,
        tx.direction,
        tx.revenue_bucket,
        `"${tx.category.replace(/"/g, '""')}"`,
        `"${(tx.cost_center ?? "").replace(/"/g, '""')}"`,
        `"${tx.description.replace(/"/g, '""')}"`,
        (tx.amount_cents / 100).toFixed(2),
        tx.status,
      ].join(","),
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `evora-financeiro-${selectedOrg?.id ?? "org"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <SiteShell>
      <section className="section-wrap space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="eyebrow">EVORA FINANCEIRO · ORÇAMENTO E FLUXO DE CAIXA</div>
            <h1 className="mt-3 font-display text-3xl font-semibold">
              {selectedOrg ? `Financeiro · ${selectedOrg.name}` : "Orçamento e Financeiro"}
            </h1>
          </div>
          <div className="flex gap-2">
            {overview && overview.transactions.length > 0 && (
              <Button type="button" variant="outline" size="sm" onClick={exportCsv}>
                Exportar CSV
              </Button>
            )}
            <Button asChild variant="outline" size="sm">
              <Link to="/organizacoes" search={selectedOrg ? { org: selectedOrg.id } : {}}>
                Voltar às organizações
              </Link>
            </Button>
          </div>
        </div>

        <OrgNav
          organizationId={selectedOrg?.id}
          organizationName={selectedOrg?.name}
          active="financeiro"
        />

        {!selectedOrg ? (
          <p className="text-muted-foreground">
            Selecione uma organização em{" "}
            <Link to="/organizacoes" className="underline">
              Organizações
            </Link>
            .
          </p>
        ) : overviewQuery.isLoading ? (
          <p className="text-sm text-muted-foreground">Carregando dados financeiros…</p>
        ) : overviewQuery.isError ? (
          <p className="text-sm text-destructive">
            Sem permissão `finance.view` ou erro ao consultar os registros financeiros.
          </p>
        ) : (
          overview && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg border border-border bg-card p-4">
                  <div className="text-xs text-muted-foreground">Receita do organizador</div>
                  <div className="mt-1 font-mono text-xl font-semibold">
                    {formatBrlFromCents(overview.summary.organizerRevenueCents)}
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-card p-4">
                  <div className="text-xs text-muted-foreground">GMV bruto (separado)</div>
                  <div className="mt-1 font-mono text-xl font-semibold">
                    {formatBrlFromCents(overview.summary.gmvGrossCents)}
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-card p-4">
                  <div className="text-xs text-muted-foreground">Despesas liquidadas</div>
                  <div className="mt-1 font-mono text-xl font-semibold">
                    {formatBrlFromCents(overview.summary.expensesSettledCents)}
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-card p-4">
                  <div className="text-xs text-muted-foreground">Resultado líquido</div>
                  <div className="mt-1 font-mono text-xl font-semibold">
                    {formatBrlFromCents(overview.summary.netSettledCents)}
                  </div>
                </div>
              </div>

              {feedback && (
                <p role="status" className="text-sm font-medium">
                  {feedback}
                </p>
              )}

              <div className="grid gap-8 lg:grid-cols-2">
                <section className="space-y-4 rounded-lg border border-border bg-card p-5">
                  <h2 className="font-display text-xl font-semibold">Orçamentos por evento</h2>
                  {overview.budgets.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {overview.budgets.map((b) => (
                        <Button
                          key={b.id}
                          size="sm"
                          variant={activeBudget?.id === b.id ? "default" : "outline"}
                          onClick={() => setSelectedBudgetId(b.id)}
                        >
                          {b.title} ({b.status})
                        </Button>
                      ))}
                    </div>
                  )}

                  {activeBudget && (
                    <div className="space-y-3 border-t border-border pt-4">
                      {(() => {
                        const totals = computeBudgetTotals(
                          activeBudget.budget_items ?? [],
                          activeBudget.tax_rate_bps,
                        );
                        return (
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <div className="rounded border border-border p-2">
                              Previsto: {formatBrlFromCents(totals.plannedTotalCents)}
                            </div>
                            <div className="rounded border border-border p-2">
                              Realizado: {formatBrlFromCents(totals.actualTotalCents)}
                            </div>
                            <div className="rounded border border-border p-2">
                              Desvio: {formatBrlFromCents(totals.varianceCents)}
                            </div>
                          </div>
                        );
                      })()}

                      {overview.canManage && activeBudget.status !== "approved" && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            approveMutation.mutate({ data: { budgetId: activeBudget.id } })
                          }
                        >
                          Aprovar orçamento
                        </Button>
                      )}

                      <ul className="space-y-2 text-sm">
                        {(activeBudget.budget_items ?? []).map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between rounded border border-border p-2"
                          >
                            <div>
                              <div className="font-medium">{item.description}</div>
                              <div className="text-xs text-muted-foreground">
                                {BUDGET_CATEGORY_LABELS[
                                  item.category as (typeof BUDGET_CATEGORIES)[number]
                                ] ?? item.category}{" "}
                                · Qtd {item.quantity}
                              </div>
                            </div>
                            <div className="text-right font-mono text-xs">
                              <div>
                                Prev:{" "}
                                {formatBrlFromCents(
                                  Math.round(item.quantity * item.unit_cost_cents),
                                )}
                              </div>
                              <div>Real: {formatBrlFromCents(item.actual_cost_cents)}</div>
                            </div>
                          </li>
                        ))}
                      </ul>

                      {overview.canManage && (
                        <form
                          onSubmit={handleAddItem}
                          className="space-y-2 border-t border-border pt-3"
                        >
                          <h3 className="text-sm font-medium">Adicionar item</h3>
                          <select
                            value={itemCategory}
                            onChange={(e) =>
                              setItemCategory(e.target.value as (typeof BUDGET_CATEGORIES)[number])
                            }
                            className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                          >
                            {BUDGET_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {BUDGET_CATEGORY_LABELS[c]}
                              </option>
                            ))}
                          </select>
                          <Input name="description" placeholder="Descrição do item *" required />
                          <div className="grid grid-cols-3 gap-2">
                            <Input
                              name="quantity"
                              type="number"
                              step="0.01"
                              min="0.01"
                              defaultValue="1"
                              required
                            />
                            <Input
                              name="unitCostBrl"
                              type="number"
                              step="0.01"
                              min="0"
                              placeholder="Unitário R$"
                              required
                            />
                            <Input
                              name="actualCostBrl"
                              type="number"
                              step="0.01"
                              min="0"
                              placeholder="Realizado R$"
                              defaultValue="0"
                            />
                          </div>
                          <Button type="submit" size="sm" variant="outline">
                            Adicionar item
                          </Button>
                        </form>
                      )}
                    </div>
                  )}

                  {overview.canManage && (
                    <form
                      onSubmit={handleCreateBudget}
                      className="space-y-2 border-t border-border pt-4"
                    >
                      <h3 className="text-sm font-medium">Novo orçamento</h3>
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
                      <Input name="title" placeholder="Título do orçamento *" required />
                      <Input
                        name="taxPercent"
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        placeholder="Taxa / Imposto (%)"
                        defaultValue="0"
                      />
                      <Button type="submit" size="sm">
                        Criar orçamento
                      </Button>
                    </form>
                  )}
                </section>

                <section className="space-y-4 rounded-lg border border-border bg-card p-5">
                  <h2 className="font-display text-xl font-semibold">
                    Contas e Fluxo de Caixa (
                    {formatBrlFromCents(overview.summary.receivablePendingCents)} a receber ·{" "}
                    {formatBrlFromCents(overview.summary.payablePendingCents)} a pagar)
                  </h2>

                  {overview.canManage && (
                    <form onSubmit={handleCreateAccount} className="flex flex-wrap gap-2">
                      <Input
                        name="name"
                        placeholder="Nova conta financeira *"
                        className="flex-1"
                        required
                      />
                      <select
                        name="accountType"
                        defaultValue="checking"
                        className="h-10 rounded-md border border-input bg-background px-2 text-sm"
                      >
                        {ACCOUNT_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <Button type="submit" variant="outline">
                        Criar conta
                      </Button>
                    </form>
                  )}

                  {overview.canManage && overview.accounts.length > 0 && (
                    <form
                      onSubmit={handleCreateTransaction}
                      className="space-y-2 border-t border-border pt-4"
                    >
                      <h3 className="text-sm font-medium">Novo lançamento</h3>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          name="accountId"
                          required
                          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                        >
                          <option value="">Conta *</option>
                          {overview.accounts.map((acc) => (
                            <option key={acc.id} value={acc.id}>
                              {acc.name}
                            </option>
                          ))}
                        </select>
                        <select
                          name="eventId"
                          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                        >
                          <option value="">Sem evento específico</option>
                          {overview.events.map((ev) => (
                            <option key={ev.id} value={ev.id}>
                              {ev.title}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={txDirection}
                          onChange={(e) =>
                            setTxDirection(
                              e.target.value as (typeof TRANSACTION_DIRECTIONS)[number],
                            )
                          }
                          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                        >
                          <option value="inflow">Entrada (Receita/Receber)</option>
                          <option value="outflow">Saída (Despesa/Pagar)</option>
                        </select>
                        <select
                          value={txBucket}
                          onChange={(e) =>
                            setTxBucket(e.target.value as (typeof REVENUE_BUCKETS)[number])
                          }
                          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                        >
                          {REVENUE_BUCKETS.map((b) => (
                            <option key={b} value={b}>
                              {REVENUE_BUCKET_LABELS[b]}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Input name="category" placeholder="Categoria *" required />
                        <Input name="costCenter" placeholder="Centro de custo" />
                      </div>
                      <Input name="description" placeholder="Descrição *" required />
                      <div className="grid grid-cols-3 gap-2">
                        <Input
                          name="amountBrl"
                          type="number"
                          step="0.01"
                          min="0.01"
                          placeholder="Valor R$ *"
                          required
                        />
                        <Input
                          name="dueDate"
                          type="date"
                          defaultValue={new Date().toISOString().slice(0, 10)}
                          required
                        />
                        <select
                          name="status"
                          defaultValue="pending"
                          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                        >
                          <option value="pending">Pendente</option>
                          <option value="settled">Liquidado</option>
                        </select>
                      </div>
                      <Button type="submit" size="sm">
                        Registrar lançamento
                      </Button>
                    </form>
                  )}

                  <ul className="space-y-2 border-t border-border pt-4 text-sm">
                    {overview.transactions.map((tx) => (
                      <li
                        key={tx.id}
                        className="flex items-center justify-between gap-2 rounded border border-border p-2"
                      >
                        <div>
                          <div className="font-medium">{tx.description}</div>
                          <div className="text-xs text-muted-foreground">
                            {tx.due_date} ·{" "}
                            {REVENUE_BUCKET_LABELS[
                              tx.revenue_bucket as (typeof REVENUE_BUCKETS)[number]
                            ] ?? tx.revenue_bucket}{" "}
                            · {tx.status}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs">
                            {tx.direction === "inflow" ? "+" : "-"}
                            {formatBrlFromCents(tx.amount_cents)}
                          </span>
                          {overview.canManage && tx.status === "pending" && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                txStatusMutation.mutate({
                                  data: { transactionId: tx.id, status: "settled" },
                                })
                              }
                            >
                              Liquidar
                            </Button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            </>
          )
        )}
      </section>
    </SiteShell>
  );
}
