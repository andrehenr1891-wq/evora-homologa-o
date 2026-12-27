import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  computeCashflowSummary,
  createBudgetItemSchema,
  createBudgetSchema,
  createFinancialAccountSchema,
  createFinancialTransactionSchema,
  updateBudgetItemActualSchema,
  updateTransactionStatusSchema,
} from "@/modules/finance/schemas";

export const getFinanceOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ organizationId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const [budgetsRes, accountsRes, transactionsRes, eventsRes, canManageRes] = await Promise.all([
      context.supabase
        .from("budgets")
        .select("*, budget_items(*)")
        .eq("organization_id", data.organizationId)
        .order("created_at", { ascending: false }),
      context.supabase
        .from("financial_accounts")
        .select("*")
        .eq("organization_id", data.organizationId)
        .order("name"),
      context.supabase
        .from("financial_transactions")
        .select("*")
        .eq("organization_id", data.organizationId)
        .order("due_date", { ascending: false })
        .limit(200),
      context.supabase
        .from("events")
        .select("id, title")
        .eq("organization_id", data.organizationId)
        .order("title"),
      context.supabase.rpc("has_org_permission", {
        org: data.organizationId,
        perm_code: "finance.manage",
      }),
    ]);

    if (budgetsRes.error || accountsRes.error || transactionsRes.error) {
      throw new Error("Não foi possível carregar os dados financeiros da organização.");
    }

    const transactions = transactionsRes.data ?? [];
    const summary = computeCashflowSummary(transactions);

    return {
      budgets: budgetsRes.data ?? [],
      accounts: accountsRes.data ?? [],
      transactions,
      events: eventsRes.data ?? [],
      summary,
      canManage: Boolean(canManageRes.data),
    };
  });

export const createBudget = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createBudgetSchema)
  .handler(async ({ context, data }) => {
    const payload: {
      organization_id: string;
      event_id: string;
      title: string;
      tax_rate_bps: number;
      created_by: string;
      notes?: string;
    } = {
      organization_id: data.organizationId,
      event_id: data.eventId,
      title: data.title,
      tax_rate_bps: data.taxRateBps,
      created_by: context.userId,
    };
    if (data.notes) payload.notes = data.notes;

    const { data: created, error } = await context.supabase
      .from("budgets")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível criar o orçamento.");
    return { id: created.id };
  });

export const approveBudget = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ budgetId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("budgets")
      .update({
        status: "approved",
        approved_by: context.userId,
        approved_at: new Date().toISOString(),
      })
      .eq("id", data.budgetId);
    if (error) throw new Error("Não foi possível aprovar o orçamento.");
    return { ok: true };
  });

export const addBudgetItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createBudgetItemSchema)
  .handler(async ({ context, data }) => {
    const { data: created, error } = await context.supabase
      .from("budget_items")
      .insert({
        organization_id: data.organizationId,
        budget_id: data.budgetId,
        category: data.category,
        description: data.description,
        quantity: data.quantity,
        unit_cost_cents: data.unitCostCents,
        actual_cost_cents: data.actualCostCents,
      })
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível adicionar o item ao orçamento.");
    return { id: created.id };
  });

export const updateBudgetItemActual = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(updateBudgetItemActualSchema)
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("budget_items")
      .update({ actual_cost_cents: data.actualCostCents })
      .eq("id", data.itemId);
    if (error) throw new Error("Não foi possível atualizar o valor realizado.");
    return { ok: true };
  });

export const createFinancialAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createFinancialAccountSchema)
  .handler(async ({ context, data }) => {
    const { data: created, error } = await context.supabase
      .from("financial_accounts")
      .insert({
        organization_id: data.organizationId,
        name: data.name,
        account_type: data.accountType,
      })
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível criar a conta financeira.");
    return { id: created.id };
  });

export const createFinancialTransaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createFinancialTransactionSchema)
  .handler(async ({ context, data }) => {
    const payload: {
      organization_id: string;
      account_id: string;
      direction: string;
      revenue_bucket: string;
      category: string;
      description: string;
      amount_cents: number;
      status: string;
      due_date: string;
      created_by: string;
      settled_at?: string;
      event_id?: string;
      cost_center?: string;
    } = {
      organization_id: data.organizationId,
      account_id: data.accountId,
      direction: data.direction,
      revenue_bucket: data.revenueBucket,
      category: data.category,
      description: data.description,
      amount_cents: data.amountCents,
      status: data.status,
      due_date: data.dueDate,
      created_by: context.userId,
    };
    if (data.status === "settled") payload.settled_at = new Date().toISOString();
    if (data.eventId) payload.event_id = data.eventId;
    if (data.costCenter) payload.cost_center = data.costCenter;

    const { data: created, error } = await context.supabase
      .from("financial_transactions")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível registrar o lançamento financeiro.");
    return { id: created.id };
  });

export const updateFinancialTransactionStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(updateTransactionStatusSchema)
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("financial_transactions")
      .update({
        status: data.status,
        settled_at: data.status === "settled" ? new Date().toISOString() : null,
      })
      .eq("id", data.transactionId);
    if (error) throw new Error("Não foi possível atualizar o status do lançamento.");
    return { ok: true };
  });
