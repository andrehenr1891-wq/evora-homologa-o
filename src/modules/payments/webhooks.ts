import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const WEBHOOK_PROVIDERS = ["asaas", "mercadopago", "stripe"] as const;
export type WebhookProvider = (typeof WEBHOOK_PROVIDERS)[number];

const DOMAIN_REGEX = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/;
const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export const organizationBrandingSchema = z.object({
  organizationId: z.string().uuid(),
  brandName: z
    .string()
    .trim()
    .min(2, "Nome da marca deve ter ao menos 2 caracteres.")
    .max(80)
    .nullable()
    .optional(),
  customDomain: z
    .string()
    .trim()
    .toLowerCase()
    .regex(DOMAIN_REGEX, "Informe um domínio válido (ex: eventos.suaempresa.com.br).")
    .nullable()
    .optional(),
  primaryColor: z
    .string()
    .regex(HEX_COLOR_REGEX, "Cor primária deve estar em formato hexadecimal #RRGGBB."),
  accentColor: z
    .string()
    .regex(HEX_COLOR_REGEX, "Cor de destaque deve estar em formato hexadecimal #RRGGBB."),
  logoUrl: z.string().trim().url("URL do logotipo inválida.").max(500).nullable().optional(),
  whitelabelEnabled: z.boolean(),
});

export type OrganizationBrandingInput = z.infer<typeof organizationBrandingSchema>;

function safeEqualUtf8(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Verifies an HMAC-SHA256 webhook signature using constant-time comparison.
 * Accepts raw hex or `sha256=<hex>` format.
 */
export function verifyHmacSha256Signature(
  payload: string,
  signatureHeader: string | null | undefined,
  secret: string | undefined,
): boolean {
  if (!secret || !signatureHeader) return false;
  const cleaned = signatureHeader.trim().replace(/^sha256=/i, "");
  if (!/^[0-9a-f]{64}$/i.test(cleaned)) return false;

  const expectedHex = createHmac("sha256", secret).update(payload, "utf8").digest("hex");
  return safeEqualUtf8(cleaned.toLowerCase(), expectedHex.toLowerCase());
}

/**
 * Verifies Stripe-style `t=<ts>,v1=<sig>` header using HMAC-SHA256 over `${t}.${payload}`.
 */
export function verifyStripeWebhookSignature(
  payload: string,
  stripeSignatureHeader: string | null | undefined,
  secret: string | undefined,
): boolean {
  if (!secret || !stripeSignatureHeader) return false;
  const parts = stripeSignatureHeader.split(",").map((part) => part.trim());
  const timestamp = parts.find((p) => p.startsWith("t="))?.slice(2);
  const v1 = parts.find((p) => p.startsWith("v1="))?.slice(3);
  if (!timestamp || !v1) return false;
  return verifyHmacSha256Signature(`${timestamp}.${payload}`, v1, secret);
}

/**
 * Verifies Mercado Pago `ts=<ts>,v1=<sig>` header or raw HMAC-SHA256 hex.
 */
export function verifyMercadoPagoSignature(
  payload: string,
  signatureHeader: string | null | undefined,
  secret: string | undefined,
): boolean {
  if (!secret || !signatureHeader) return false;
  const parts = signatureHeader.split(",").map((part) => part.trim());
  const v1 = parts.find((p) => p.startsWith("v1="))?.slice(3);
  const candidate = v1 ?? signatureHeader;
  return verifyHmacSha256Signature(payload, candidate, secret);
}

/**
 * Verifies Asaas static webhook token in constant time.
 */
export function verifyAsaasToken(
  headerToken: string | null | undefined,
  expectedToken: string | undefined,
): boolean {
  if (!headerToken || !expectedToken) return false;
  return safeEqualUtf8(headerToken.trim(), expectedToken.trim());
}

export function extractWebhookEventInfo(
  provider: WebhookProvider,
  body: Record<string, unknown>,
): {
  externalEventId: string;
  eventType: string;
  payloadSummary: Record<string, unknown>;
} {
  const rawId =
    typeof body["id"] === "string"
      ? body["id"]
      : typeof body["id"] === "number"
        ? String(body["id"])
        : typeof body["eventId"] === "string"
          ? body["eventId"]
          : `evt_${Date.now()}`;

  const rawType =
    typeof body["event"] === "string"
      ? body["event"]
      : typeof body["type"] === "string"
        ? body["type"]
        : typeof body["action"] === "string"
          ? body["action"]
          : "unknown";

  return {
    externalEventId: rawId,
    eventType: rawType,
    payloadSummary: {
      provider,
      eventType: rawType,
      externalEventId: rawId,
      keys: Object.keys(body).slice(0, 15),
    },
  };
}
