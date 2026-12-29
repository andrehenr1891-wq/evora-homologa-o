export type AiActionCategory =
  | "read_analysis"
  | "suggest_tasks"
  | "budget_estimate"
  | "financial_mutation"
  | "contract_approval"
  | "bulk_dispatch"
  | "record_deletion";

const SENSITIVE_ACTIONS = new Set<AiActionCategory>([
  "financial_mutation",
  "contract_approval",
  "bulk_dispatch",
  "record_deletion",
]);

/**
 * Enforces mandatory human authorization for financial, contractual,
 * deletion, or mass-communication actions.
 */
export function requiresHumanApprovalForAction(action: AiActionCategory): boolean {
  return SENSITIVE_ACTIONS.has(action);
}

export function resolveAiProviderConfig(preferred: "lovable_gateway" | "gemini" | "openai"): {
  provider: string;
  configured: boolean;
  envVar: string;
} {
  const envMap: Record<typeof preferred, string> = {
    lovable_gateway: "LOVABLE_API_KEY",
    gemini: "GEMINI_API_KEY",
    openai: "OPENAI_API_KEY",
  };
  const envVar = envMap[preferred];
  const val = process.env[envVar];
  return {
    provider: preferred,
    configured: Boolean(val && val.trim().length > 0),
    envVar,
  };
}

export function evaluateAiUsageQuota(
  tokensUsedThisMonth: number,
  monthlyLimitTokens: number,
): { allowed: boolean; remainingTokens: number | null; usagePercent: number } {
  if (monthlyLimitTokens < 0) {
    return { allowed: true, remainingTokens: null, usagePercent: 0 };
  }
  const safeLimit = Math.max(1, monthlyLimitTokens);
  const remainingTokens = Math.max(0, safeLimit - tokensUsedThisMonth);
  const usagePercent = Math.min(100, Math.round((tokensUsedThisMonth / safeLimit) * 100));
  return {
    allowed: tokensUsedThisMonth < safeLimit,
    remainingTokens,
    usagePercent,
  };
}

export interface SmartBudgetAllocation {
  category: string;
  percentage: number;
  estimatedCents: number;
  basis: "estimativa_parametrica";
}

/**
 * Generates a structured initial budget allocation estimate by category,
 * explicitly tagged as parametric estimate (not real supplier quotes).
 */
export function generateSmartBudgetEstimate(params: {
  eventType: "corporate" | "festival" | "sports" | "conference";
  estimatedAttendees: number;
  availableBudgetCents: number;
}): {
  perAttendeeCents: number;
  allocations: SmartBudgetAllocation[];
  disclaimer: string;
} {
  const safeBudget = Math.max(0, params.availableBudgetCents);
  const safeAttendees = Math.max(1, params.estimatedAttendees);

  const weightsByType: Record<typeof params.eventType, Array<[string, number]>> = {
    corporate: [
      ["Local e Estrutura", 30],
      ["Audiovisual e Palco", 25],
      ["Alimentação e Coffee", 25],
      ["Equipe e Credenciamento", 12],
      ["Reserva Técnica", 8],
    ],
    festival: [
      ["Atrações e Palco", 40],
      ["Som, Luz e Estrutura", 25],
      ["Segurança e Brigada", 15],
      ["Marketing e Divulgação", 12],
      ["Reserva Técnica", 8],
    ],
    sports: [
      ["Kits, Medalhas e Peito", 35],
      ["Cronometragem e Staff", 25],
      ["Hidratação e Saúde", 20],
      ["Sinalização e Percurso", 12],
      ["Reserva Técnica", 8],
    ],
    conference: [
      ["Espaço e Salas", 32],
      ["Palestrantes e Conteúdo", 24],
      ["Audiovisual e Streaming", 22],
      ["Credenciamento e Materiais", 14],
      ["Reserva Técnica", 8],
    ],
  };

  const allocations: SmartBudgetAllocation[] = weightsByType[params.eventType].map(
    ([category, percentage]) => ({
      category,
      percentage,
      estimatedCents: Math.round((safeBudget * percentage) / 100),
      basis: "estimativa_parametrica",
    }),
  );

  return {
    perAttendeeCents: Math.round(safeBudget / safeAttendees),
    allocations,
    disclaimer:
      "Estimativa paramétrica inicial. Substitua por cotações reais de fornecedores no módulo Orçamento & EVORA Market.",
  };
}
