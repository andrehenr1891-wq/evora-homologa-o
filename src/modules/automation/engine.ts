import { z } from "zod";

export const AUTOMATION_TRIGGER_EVENTS = [
  "payment_confirmed",
  "task_overdue",
  "event_readiness_check",
  "supplier_hired",
  "sponsorship_deliverable_due",
  "ticket_stock_low",
  "subscription_past_due",
  "event_completed",
] as const;

export type AutomationTriggerEvent = (typeof AUTOMATION_TRIGGER_EVENTS)[number];

export const enqueueAutomationJobSchema = z.object({
  organizationId: z.string().uuid(),
  ruleId: z.string().uuid().optional(),
  triggerEvent: z.enum(AUTOMATION_TRIGGER_EVENTS),
  entityId: z.string().trim().min(1).max(120),
  payload: z.record(z.string(), z.unknown()).default({}),
  maxAttempts: z.number().int().min(1).max(10).default(3),
});

export function buildAutomationJobIdempotencyKey(
  triggerEvent: AutomationTriggerEvent,
  entityId: string,
): string {
  return `${triggerEvent}:${entityId.trim()}`;
}

/**
 * Exponential backoff in seconds (30s, 120s, 480s, ... capped at 3600s).
 */
export function computeRetryBackoffSeconds(attempts: number): number {
  const safeAttempts = Math.max(1, attempts);
  return Math.min(3600, 30 * Math.pow(4, safeAttempts - 1));
}

export function shouldDeadLetterJob(attempts: number, maxAttempts: number): boolean {
  return attempts >= Math.max(1, maxAttempts);
}

/**
 * Enforces LGPD opt-in/opt-out preference before Omnichannel dispatch.
 * Defaults to allowed only when explicit opt-out is not recorded.
 */
export function canDispatchToContact(
  preferences: ReadonlyArray<{ contact_identifier: string; channel: string; opted_in: boolean }>,
  contactIdentifier: string,
  channel: string,
): boolean {
  const match = preferences.find(
    (p) =>
      p.contact_identifier.toLowerCase() === contactIdentifier.trim().toLowerCase() &&
      p.channel === channel,
  );
  return match ? match.opted_in : true;
}
