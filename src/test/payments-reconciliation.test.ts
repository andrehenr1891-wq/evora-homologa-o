import { describe, expect, it } from "vitest";
import {
  PROVIDER_CAPABILITIES,
  canTransitionOrderStatus,
  canTransitionPaymentStatus,
  getProviderServerCredentialStatus,
  normalizeWebhookPayload,
} from "@/modules/payments/adapters";

describe("FASE D — Máquina de Estados, Adaptadores e Conciliação de Webhooks", () => {
  it("impõe transições formais de pedido e pagamento", () => {
    expect(canTransitionOrderStatus("pending_payment", "paid")).toBe(true);
    expect(canTransitionOrderStatus("paid", "refunded")).toBe(true);
    expect(canTransitionOrderStatus("refunded", "paid")).toBe(false);
    expect(canTransitionOrderStatus("cancelled", "paid")).toBe(false);

    expect(canTransitionPaymentStatus("pending", "paid")).toBe(true);
    expect(canTransitionPaymentStatus("paid", "chargeback")).toBe(true);
    expect(canTransitionPaymentStatus("failed", "paid")).toBe(false);
  });

  it("normaliza eventos de webhook para Asaas, Stripe e Mercado Pago", () => {
    const orderId = "11111111-1111-4111-8111-111111111111";

    const asaas = normalizeWebhookPayload("asaas", {
      event: "PAYMENT_CONFIRMED",
      payment: {
        id: "pay_asaas_123",
        externalReference: orderId,
        value: 100.0,
        netValue: 96.5,
      },
    });
    expect(asaas).toEqual({
      action: "confirm",
      externalChargeId: "pay_asaas_123",
      orderId,
      feeCents: 350,
    });

    const stripe = normalizeWebhookPayload("stripe", {
      type: "charge.refunded",
      data: {
        object: {
          id: "ch_stripe_99",
          metadata: { order_id: orderId },
        },
      },
    });
    expect(stripe).toEqual({
      action: "refund",
      externalChargeId: "ch_stripe_99",
      orderId,
      feeCents: 0,
    });

    const mp = normalizeWebhookPayload("mercadopago", {
      action: "payment.approved",
      data: { id: 987654, external_reference: orderId },
    });
    expect(mp).toEqual({
      action: "confirm",
      externalChargeId: "987654",
      orderId,
      feeCents: 0,
    });
  });

  it("declara capacidades reais por provedor e verifica credenciais no servidor sem simular", () => {
    expect(PROVIDER_CAPABILITIES.asaas.supportsPix).toBe(true);
    expect(PROVIDER_CAPABILITIES.stripe.supportsPix).toBe(false);

    const status = getProviderServerCredentialStatus("asaas");
    expect(status.envVar).toBe("ASAAS_API_KEY");
    expect(typeof status.configured).toBe("boolean");
  });
});
