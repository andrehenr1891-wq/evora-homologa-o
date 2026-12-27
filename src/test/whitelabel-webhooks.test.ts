import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  extractWebhookEventInfo,
  organizationBrandingSchema,
  verifyAsaasToken,
  verifyHmacSha256Signature,
  verifyMercadoPagoSignature,
  verifyStripeWebhookSignature,
} from "@/modules/payments/webhooks";

describe("Fase 14 — White-label & Webhooks de Pagamento", () => {
  it("valida assinatura HMAC-SHA256 com prefixo ou hex puro e rejeita adulteração", () => {
    const secret = "whsec_test_evora_secret";
    const payload = JSON.stringify({ id: "evt_1", type: "payment.succeeded" });
    const sig = createHmac("sha256", secret).update(payload, "utf8").digest("hex");

    expect(verifyHmacSha256Signature(payload, sig, secret)).toBe(true);
    expect(verifyHmacSha256Signature(payload, `sha256=${sig}`, secret)).toBe(true);
    expect(verifyHmacSha256Signature(`${payload} `, sig, secret)).toBe(false);
    expect(verifyHmacSha256Signature(payload, sig, "")).toBe(false);
    expect(verifyHmacSha256Signature(payload, "invalid-hex", secret)).toBe(false);
  });

  it("valida assinatura Stripe (t=...,v1=...), Mercado Pago e token Asaas", () => {
    const secret = "secret_provider_123";
    const payload = '{"id":"evt_99","event":"PAYMENT_CONFIRMED"}';
    const ts = "1735267200";
    const stripeSig = createHmac("sha256", secret).update(`${ts}.${payload}`, "utf8").digest("hex");
    expect(verifyStripeWebhookSignature(payload, `t=${ts},v1=${stripeSig}`, secret)).toBe(true);
    expect(verifyStripeWebhookSignature(payload, `t=${ts},v1=deadbeef`, secret)).toBe(false);

    const mpSig = createHmac("sha256", secret).update(payload, "utf8").digest("hex");
    expect(verifyMercadoPagoSignature(payload, `ts=${ts},v1=${mpSig}`, secret)).toBe(true);
    expect(verifyAsaasToken("asaas_tok_abc", "asaas_tok_abc")).toBe(true);
    expect(verifyAsaasToken("asaas_tok_wrong", "asaas_tok_abc")).toBe(false);
  });

  it("extrai informações de evento de webhook de forma segura", () => {
    const info = extractWebhookEventInfo("stripe", {
      id: "evt_stripe_1",
      type: "checkout.session.completed",
      data: { object: { id: "cs_1" } },
    });
    expect(info.externalEventId).toBe("evt_stripe_1");
    expect(info.eventType).toBe("checkout.session.completed");
    expect(info.payloadSummary).toMatchObject({ provider: "stripe" });
  });

  it("valida schema de branding White-label (domínio e cores hex)", () => {
    const valid = organizationBrandingSchema.safeParse({
      organizationId: "11111111-1111-4111-8111-111111111111",
      brandName: "Minha Produtora",
      customDomain: "ingressos.minhaprodutora.com.br",
      primaryColor: "#06B6D4",
      accentColor: "#2563EB",
      logoUrl: "https://cdn.minhaprodutora.com.br/logo.svg",
      whitelabelEnabled: true,
    });
    expect(valid.success).toBe(true);

    const invalidHex = organizationBrandingSchema.safeParse({
      organizationId: "11111111-1111-4111-8111-111111111111",
      primaryColor: "cyan",
      accentColor: "#2563EB",
      whitelabelEnabled: false,
    });
    expect(invalidHex.success).toBe(false);

    const invalidDomain = organizationBrandingSchema.safeParse({
      organizationId: "11111111-1111-4111-8111-111111111111",
      customDomain: "http://nao-e-dominio",
      primaryColor: "#06B6D4",
      accentColor: "#2563EB",
      whitelabelEnabled: true,
    });
    expect(invalidDomain.success).toBe(false);
  });
});
