import { z } from "zod";

export const BUDGET_CATEGORIES = [
  "structure",
  "venue",
  "catering",
  "communication",
  "marketing",
  "team",
  "security",
  "technology",
  "transport",
  "lodging",
  "audiovisual",
  "services",
  "other",
] as const;

export const BUDGET_CATEGORY_LABELS: Record<(typeof BUDGET_CATEGORIES)[number], string> = {
  structure: "Estrutura",
  venue: "Espaço",
  catering: "Alimentação",
  communication: "Comunicação",
  marketing: "Marketing",
  team: "Equipe",
  security: "Segurança",
  technology: "Tecnologia",
  transport: "Transporte",
  lodging: "Hospedagem",
  audiovisual: "Audiovisual",
  services: "Serviços",
  other: "Outros",
};

export const BUDGET_STATUSES = ["draft", "pending_approval", "approved", "archived"] as const;

export const ACCOUNT_TYPES = ["checking", "savings", "cash", "gateway_clearing", "other"] as const;

export const TRANSACTION_DIRECTIONS = ["inflow", "outflow"] as const;

export const REVENUE_BUCKETS = [
  "organizer_revenue",
  "gmv_gross",
  "evora_fee",
  "supplier_payout",
  "payment_fee",
  "refund",
  "chargeback",
  "operational_expense",
] as const;

export const REVENUE_BUCKET_LABELS: Record<(typeof REVENUE_BUCKETS)[number], string> = {
  organizer_revenue: "Receita do organizador",
  gmv_gross: "GMV bruto (ingressos)",
  evora_fee: "Taxa EVORA",
  supplier_payout: "Repasse a fornecedor",
  payment_fee: "Taxa de pagamento",
  refund: "Reembolso",
  chargeback: "Chargeback",
  operational_expense: "Despesa operacional",
};

export const TRANSACTION_STATUSES = ["pending", "settled", "cancelled"] as const;

export function formatBrlFromCents(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

export function computeBudgetTotals(
  items: ReadonlyArray<{
    quantity: number;
    unit_cost_cents: number;
    actual_cost_cents: number;
  }>,
  taxRateBps: number,
) {
  const plannedSubtotalCents = items.reduce(
    (sum, item) => sum + Math.round(item.quantity * item.unit_cost_cents),
    0,
  );
  const taxCents = Math.round((plannedSubtotalCents * taxRateBps) / 10000);
  const plannedTotalCents = plannedSubtotalCents + taxCents;
  const actualTotalCents = items.reduce((sum, item) => sum + item.actual_cost_cents, 0);
  const varianceCents = actualTotalCents - plannedTotalCents;

  return {
    plannedSubtotalCents,
    taxCents,
    plannedTotalCents,
    actualTotalCents,
    varianceCents,
  };
}

export function computeCashflowSummary(
  transactions: ReadonlyArray<{
    direction: string;
    revenue_bucket: string;
    amount_cents: number;
    status: string;
  }>,
) {
  let gmvGrossCents = 0;
  let organizerRevenueCents = 0;
  let evoraFeeCents = 0;
  let expensesSettledCents = 0;
  let inflowSettledCents = 0;
  let receivablePendingCents = 0;
  let payablePendingCents = 0;

  for (const tx of transactions) {
    if (tx.status === "cancelled") continue;

    if (tx.status === "pending") {
      if (tx.direction === "inflow") receivablePendingCents += tx.amount_cents;
      else payablePendingCents += tx.amount_cents;
      continue;
    }

    if (tx.revenue_bucket === "gmv_gross") {
      gmvGrossCents += tx.amount_cents;
    } else if (tx.revenue_bucket === "evora_fee") {
      evoraFeeCents += tx.amount_cents;
    } else if (tx.revenue_bucket === "organizer_revenue" && tx.direction === "inflow") {
      organizerRevenueCents += tx.amount_cents;
    }

    if (tx.direction === "inflow") {
      inflowSettledCents += tx.amount_cents;
    } else {
      expensesSettledCents += tx.amount_cents;
    }
  }

  return {
    gmvGrossCents,
    organizerRevenueCents,
    evoraFeeCents,
    inflowSettledCents,
    expensesSettledCents,
    netSettledCents: inflowSettledCents - expensesSettledCents,
    receivablePendingCents,
    payablePendingCents,
  };
}

export const createBudgetSchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid("Selecione um evento válido."),
  title: z.string().trim().min(2).max(160),
  taxRateBps: z.number().int().min(0).max(10000).default(0),
  notes: z.string().trim().max(2000).optional(),
});

export const createBudgetItemSchema = z.object({
  organizationId: z.string().uuid(),
  budgetId: z.string().uuid(),
  category: z.enum(BUDGET_CATEGORIES),
  description: z.string().trim().min(2).max(240),
  quantity: z.number().positive().max(1000000),
  unitCostCents: z.number().int().nonnegative().max(10000000000),
  actualCostCents: z.number().int().nonnegative().max(10000000000).default(0),
});

export const updateBudgetItemActualSchema = z.object({
  itemId: z.string().uuid(),
  actualCostCents: z.number().int().nonnegative().max(10000000000),
});

export const createFinancialAccountSchema = z.object({
  organizationId: z.string().uuid(),
  name: z.string().trim().min(2).max(120),
  accountType: z.enum(ACCOUNT_TYPES).default("checking"),
});

export const createFinancialTransactionSchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid().optional(),
  accountId: z.string().uuid("Selecione uma conta financeira."),
  direction: z.enum(TRANSACTION_DIRECTIONS),
  revenueBucket: z.enum(REVENUE_BUCKETS),
  category: z.string().trim().min(2).max(80),
  costCenter: z.string().trim().max(80).optional(),
  description: z.string().trim().min(2).max(240),
  amountCents: z.number().int().positive().max(10000000000),
  status: z.enum(["pending", "settled"]).default("pending"),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida."),
});

export const updateTransactionStatusSchema = z.object({
  transactionId: z.string().uuid(),
  status: z.enum(TRANSACTION_STATUSES),
});
