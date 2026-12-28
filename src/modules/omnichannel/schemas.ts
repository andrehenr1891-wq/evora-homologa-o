import { z } from "zod";

export const OMNICHANNEL_CHANNELS = ["whatsapp", "email", "sms", "push"] as const;
export type OmnichannelChannel = (typeof OMNICHANNEL_CHANNELS)[number];

export const OMNICHANNEL_TRIGGERS = [
  "ticket_purchased",
  "event_reminder_24h",
  "sponsorship_due",
  "checkin_confirmed",
  "custom_campaign",
] as const;
export type OmnichannelTrigger = (typeof OMNICHANNEL_TRIGGERS)[number];

export const omnichannelTemplateSchema = z.object({
  organizationId: z.string().uuid(),
  channel: z.enum(OMNICHANNEL_CHANNELS),
  triggerEvent: z.enum(OMNICHANNEL_TRIGGERS),
  templateName: z
    .string()
    .trim()
    .min(2, "Nome do template deve ter ao menos 2 caracteres.")
    .max(120),
  subject: z.string().trim().max(160).nullable().optional(),
  bodyTemplate: z
    .string()
    .trim()
    .min(5, "Corpo da mensagem deve ter ao menos 5 caracteres.")
    .max(2000),
  active: z.boolean().default(true),
});

export const omnichannelDispatchSchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid().nullable().optional(),
  templateId: z.string().uuid().nullable().optional(),
  channel: z.enum(OMNICHANNEL_CHANNELS),
  recipientContact: z.string().trim().min(3, "Informe um e-mail ou telefone válido.").max(160),
  bodyTemplate: z.string().trim().min(1).max(2000),
  variables: z.record(z.string(), z.string()).optional(),
});

export const predictiveForecastInputSchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid().nullable().optional(),
  forecastHorizonDays: z.number().int().min(1).max(365).default(14),
});

export function renderOmnichannelTemplate(
  template: string,
  variables: Record<string, string> = {},
): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, key: string) => {
    const value = variables[key];
    return typeof value === "string" && value.length > 0 ? value : `[${key}]`;
  });
}

export interface PredictiveForecastMetrics {
  projectedTickets: number;
  projectedRevenueCents: number;
  breakEvenGapCents: number;
  marginAlertLevel: "healthy" | "attention" | "critical";
  recommendation: string;
}

/**
 * Computes real elapsed sales days from the earliest paid order timestamp,
 * avoiding fixed hardcoded time windows. Defaults to 1 day when no orders exist.
 */
export function computeElapsedSalesDays(
  orderDatesIso: ReadonlyArray<string>,
  nowMs: number = Date.now(),
): number {
  const validMs = orderDatesIso
    .map((iso) => Date.parse(iso))
    .filter((ms) => Number.isFinite(ms) && ms <= nowMs);
  if (validMs.length === 0) return 1;
  const earliestMs = Math.min(...validMs);
  return Math.max(1, Math.ceil((nowMs - earliestMs) / 86_400_000));
}

/**
 * Computes deterministic predictive demand and break-even margin alerts
 * from real sales velocity, remaining ticket capacity, and planned expenses.
 */
export function computePredictiveForecast(params: {
  soldTickets: number;
  totalCapacity: number;
  averageTicketPriceCents: number;
  realizedRevenueCents: number;
  plannedExpensesCents: number;
  daysElapsed: number;
  forecastHorizonDays: number;
}): PredictiveForecastMetrics {
  const safeDaysElapsed = Math.max(1, params.daysElapsed);
  const dailyVelocity = params.soldTickets / safeDaysElapsed;
  const remainingCapacity = Math.max(0, params.totalCapacity - params.soldTickets);
  const rawProjectedAdditional = Math.round(dailyVelocity * params.forecastHorizonDays);
  const projectedAdditional =
    params.totalCapacity > 0
      ? Math.min(remainingCapacity, rawProjectedAdditional)
      : rawProjectedAdditional;

  const projectedTickets = params.soldTickets + projectedAdditional;
  const projectedRevenueCents =
    params.realizedRevenueCents + projectedAdditional * Math.max(0, params.averageTicketPriceCents);
  const breakEvenGapCents = projectedRevenueCents - params.plannedExpensesCents;

  let marginAlertLevel: "healthy" | "attention" | "critical" = "healthy";
  let recommendation =
    "Ritmo de vendas saudável: receita projetada cobre o orçamento planejado com margem positiva.";

  if (breakEvenGapCents < 0) {
    marginAlertLevel = "critical";
    recommendation =
      "Alerta crítico de break-even: receita projetada está abaixo das despesas planejadas. Acione campanha de lote ou reduza custos.";
  } else if (
    params.plannedExpensesCents > 0 &&
    breakEvenGapCents < Math.round(params.plannedExpensesCents * 0.15)
  ) {
    marginAlertLevel = "attention";
    recommendation =
      "Margem projetada inferior a 15% sobre o orçamento. Considere campanhas Omnichannel de conversão para acelerar o lote atual.";
  }

  return {
    projectedTickets,
    projectedRevenueCents,
    breakEvenGapCents,
    marginAlertLevel,
    recommendation,
  };
}
