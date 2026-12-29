import { describe, expect, it } from "vitest";
import {
  buildAutomationJobIdempotencyKey,
  canDispatchToContact,
  computeRetryBackoffSeconds,
  enqueueAutomationJobSchema,
  shouldDeadLetterJob,
} from "@/modules/automation/engine";

describe("FASE G — Motor de Automação & Preferências Omnichannel", () => {
  it("gera chaves de idempotência determinísticas e calcula backoff exponencial", () => {
    expect(buildAutomationJobIdempotencyKey("payment_confirmed", "ord_123")).toBe(
      "payment_confirmed:ord_123",
    );
    expect(computeRetryBackoffSeconds(1)).toBe(30);
    expect(computeRetryBackoffSeconds(2)).toBe(120);
    expect(computeRetryBackoffSeconds(3)).toBe(480);
    expect(computeRetryBackoffSeconds(10)).toBe(3600);
    expect(shouldDeadLetterJob(3, 3)).toBe(true);
    expect(shouldDeadLetterJob(2, 3)).toBe(false);
  });

  it("respeita opt-out de comunicação por contato e canal", () => {
    const prefs = [
      { contact_identifier: "maria@evora.com.br", channel: "email", opted_in: false },
      { contact_identifier: "+5531999998888", channel: "whatsapp", opted_in: true },
    ];
    expect(canDispatchToContact(prefs, "MARIA@EVORA.COM.BR", "email")).toBe(false);
    expect(canDispatchToContact(prefs, "maria@evora.com.br", "whatsapp")).toBe(true);
    expect(canDispatchToContact(prefs, "+5531999998888", "whatsapp")).toBe(true);
  });

  it("valida schema de enfileiramento de job", () => {
    expect(
      enqueueAutomationJobSchema.safeParse({
        organizationId: "11111111-1111-4111-8111-111111111111",
        triggerEvent: "ticket_stock_low",
        entityId: "batch_vip_1",
        payload: { remaining: 5 },
      }).success,
    ).toBe(true);
  });
});
