import type { WebhookProvider } from "@/modules/payments/webhooks";

export type OrderState = "pending_payment" | "paid" | "cancelled" | "refunded";
export type PaymentState = "pending" | "processing" | "paid" | "failed" | "refunded" | "chargeback";
export type WebhookBusinessAction = "confirm" | "refund" | "chargeback" | "fail" | "ignore";

const ORDER_TRANSITIONS: Record<OrderState, ReadonlyArray<OrderState>> = {
  pending_payment: ["paid", "cancelled", "refunded"],
  paid: ["refunded", "cancelled"],
  cancelled: [],
  refunded: [],
};

const PAYMENT_TRANSITIONS: Record<PaymentState, ReadonlyArray<PaymentState>> = {
  pending: ["processing", "paid", "failed", "refunded"],
  processing: ["paid", "failed", "refunded"],
  paid: ["refunded", "chargeback"],
  failed: [],
  refunded: [],
  chargeback: [],
};

export function canTransitionOrderStatus(from: OrderState, to: OrderState): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}

export function canTransitionPaymentStatus(from: PaymentState, to: PaymentState): boolean {
  return PAYMENT_TRANSITIONS[from].includes(to);
}

export interface ProviderCapabilities {
  provider: WebhookProvider;
  supportsPix: boolean;
  supportsCard: boolean;
  supportsRefund: boolean;
}

export const PROVIDER_CAPABILITIES: Record<WebhookProvider, ProviderCapabilities> = {
  asaas: { provider: "asaas", supportsPix: true, supportsCard: true, supportsRefund: true },
  mercadopago: {
    provider: "mercadopago",
    supportsPix: true,
    supportsCard: true,
    supportsRefund: true,
  },
  stripe: { provider: "stripe", supportsPix: false, supportsCard: true, supportsRefund: true },
};

export interface NormalizedWebhookAction {
  action: WebhookBusinessAction;
  externalChargeId: string | null;
  orderId: string | null;
  feeCents: number;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function extractUuid(val: unknown): string | null {
  return typeof val === "string" && UUID_REGEX.test(val.trim()) ? val.trim() : null;
}

export function normalizeWebhookPayload(
  provider: WebhookProvider,
  body: Record<string, unknown>,
): NormalizedWebhookAction {
  if (provider === "asaas") {
    const event = String(body["event"] ?? "").toUpperCase();
    const payment = (body["payment"] as Record<string, unknown> | undefined) ?? {};
    const externalChargeId = typeof payment["id"] === "string" ? payment["id"] : null;
    const orderId = extractUuid(payment["externalReference"]);
    const valueReais = typeof payment["value"] === "number" ? payment["value"] : 0;
    const netReais = typeof payment["netValue"] === "number" ? payment["netValue"] : valueReais;
    const feeCents = Math.max(0, Math.round((valueReais - netReais) * 100));

    if (event === "PAYMENT_CONFIRMED" || event === "PAYMENT_RECEIVED") {
      return { action: "confirm", externalChargeId, orderId, feeCents };
    }
    if (event === "PAYMENT_REFUNDED") {
      return { action: "refund", externalChargeId, orderId, feeCents: 0 };
    }
    if (event === "PAYMENT_CHARGEBACK_REQUESTED") {
      return { action: "chargeback", externalChargeId, orderId, feeCents: 0 };
    }
    if (event === "PAYMENT_OVERDUE" || event === "PAYMENT_DELETED") {
      return { action: "fail", externalChargeId, orderId, feeCents: 0 };
    }
    return { action: "ignore", externalChargeId, orderId, feeCents: 0 };
  }

  if (provider === "stripe") {
    const type = String(body["type"] ?? "").toLowerCase();
    const dataObj = ((body["data"] as Record<string, unknown> | undefined)?.["object"] ??
      {}) as Record<string, unknown>;
    const metadata = (dataObj["metadata"] as Record<string, unknown> | undefined) ?? {};
    const externalChargeId = typeof dataObj["id"] === "string" ? dataObj["id"] : null;
    const orderId = extractUuid(metadata["order_id"] ?? dataObj["client_reference_id"]);

    if (type === "checkout.session.completed" || type === "charge.succeeded") {
      return { action: "confirm", externalChargeId, orderId, feeCents: 0 };
    }
    if (type === "charge.refunded") {
      return { action: "refund", externalChargeId, orderId, feeCents: 0 };
    }
    if (type === "charge.dispute.created") {
      return { action: "chargeback", externalChargeId, orderId, feeCents: 0 };
    }
    if (type === "checkout.session.expired" || type === "payment_intent.payment_failed") {
      return { action: "fail", externalChargeId, orderId, feeCents: 0 };
    }
    return { action: "ignore", externalChargeId, orderId, feeCents: 0 };
  }

  // mercadopago
  const actionStr = String(body["action"] ?? body["type"] ?? "").toLowerCase();
  const dataObj = (body["data"] as Record<string, unknown> | undefined) ?? {};
  const externalChargeId =
    typeof dataObj["id"] === "string" || typeof dataObj["id"] === "number"
      ? String(dataObj["id"])
      : null;
  const orderId = extractUuid(body["external_reference"] ?? dataObj["external_reference"]);

  if (actionStr === "payment.approved" || actionStr === "payment.created") {
    return { action: "confirm", externalChargeId, orderId, feeCents: 0 };
  }
  if (actionStr === "payment.refunded") {
    return { action: "refund", externalChargeId, orderId, feeCents: 0 };
  }
  if (actionStr === "payment.rejected" || actionStr === "payment.cancelled") {
    return { action: "fail", externalChargeId, orderId, feeCents: 0 };
  }
  return { action: "ignore", externalChargeId, orderId, feeCents: 0 };
}

export function getProviderServerCredentialStatus(provider: WebhookProvider): {
  configured: boolean;
  envVar: string;
} {
  const envMap: Record<WebhookProvider, string> = {
    asaas: "ASAAS_API_KEY",
    mercadopago: "MERCADOPAGO_ACCESS_TOKEN",
    stripe: "STRIPE_SECRET_KEY",
  };
  const envVar = envMap[provider];
  const value = process.env[envVar];
  return {
    configured: Boolean(value && value.trim().length > 0),
    envVar,
  };
}
