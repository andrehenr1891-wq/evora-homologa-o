import { createClient } from "@supabase/supabase-js";
import { createFileRoute } from "@tanstack/react-router";
import type { Database, Json } from "@/integrations/supabase/types";
import { normalizeWebhookPayload } from "@/modules/payments/adapters";
import {
  WEBHOOK_PROVIDERS,
  type WebhookProvider,
  extractWebhookEventInfo,
  verifyAsaasToken,
  verifyMercadoPagoSignature,
  verifyStripeWebhookSignature,
} from "@/modules/payments/webhooks";

function isWebhookProvider(value: string): value is WebhookProvider {
  return (WEBHOOK_PROVIDERS as readonly string[]).includes(value);
}

function getProviderSecret(provider: WebhookProvider): string | undefined {
  switch (provider) {
    case "asaas":
      return process.env["ASAAS_WEBHOOK_TOKEN"];
    case "mercadopago":
      return process.env["MERCADOPAGO_WEBHOOK_SECRET"];
    case "stripe":
      return process.env["STRIPE_WEBHOOK_SECRET"];
  }
}

function verifyProviderRequest(
  provider: WebhookProvider,
  request: Request,
  rawBody: string,
  secret: string,
): boolean {
  switch (provider) {
    case "asaas":
      return verifyAsaasToken(request.headers.get("asaas-access-token"), secret);
    case "mercadopago":
      return verifyMercadoPagoSignature(rawBody, request.headers.get("x-signature"), secret);
    case "stripe":
      return verifyStripeWebhookSignature(rawBody, request.headers.get("stripe-signature"), secret);
  }
}

export const Route = createFileRoute("/api/webhooks/$provider")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const providerParam = params.provider.toLowerCase();
        if (!isWebhookProvider(providerParam)) {
          return Response.json({ error: "Unsupported webhook provider" }, { status: 400 });
        }

        const secret = getProviderSecret(providerParam);
        if (!secret || secret.trim().length === 0) {
          return Response.json(
            { error: "Webhook secret is not configured on this server" },
            { status: 503 },
          );
        }

        const rawBody = await request.text();
        const signatureValid = verifyProviderRequest(providerParam, request, rawBody, secret);
        if (!signatureValid) {
          return Response.json({ error: "Invalid webhook signature" }, { status: 401 });
        }

        let parsedBody: Record<string, unknown> = {};
        try {
          const decoded = JSON.parse(rawBody) as unknown;
          if (decoded && typeof decoded === "object" && !Array.isArray(decoded)) {
            parsedBody = decoded as Record<string, unknown>;
          }
        } catch {
          return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
        }

        const info = extractWebhookEventInfo(providerParam, parsedBody);
        const normalized = normalizeWebhookPayload(providerParam, parsedBody);

        const supabaseUrl = process.env["VITE_SUPABASE_URL"] ?? process.env["SUPABASE_URL"];
        const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
        let persisted = false;
        let reconciliation: unknown = null;

        if (supabaseUrl && serviceRoleKey) {
          const adminClient = createClient<Database>(supabaseUrl, serviceRoleKey, {
            auth: { persistSession: false, autoRefreshToken: false },
          });
          const { error } = await adminClient.from("payment_webhook_events").insert({
            provider: providerParam,
            external_event_id: info.externalEventId,
            event_type: info.eventType,
            signature_valid: true,
            processing_status: "received",
            payload_summary: info.payloadSummary as NonNullable<Json>,
          });
          if (!error) {
            persisted = true;
            const { data: rpcRes } = await adminClient.rpc("process_payment_webhook_event", {
              p_provider: providerParam,
              p_external_event_id: info.externalEventId,
              p_action: normalized.action,
              ...(normalized.externalChargeId
                ? { p_external_charge_id: normalized.externalChargeId }
                : {}),
              ...(normalized.orderId ? { p_order_id: normalized.orderId } : {}),
              p_fee_cents: normalized.feeCents,
            });
            reconciliation = rpcRes ?? null;
          } else if (error.code === "23505") {
            persisted = true;
            reconciliation = { idempotentDuplicate: true };
          }
        }

        return Response.json({
          received: true,
          provider: providerParam,
          externalEventId: info.externalEventId,
          eventType: info.eventType,
          action: normalized.action,
          persisted,
          reconciliation,
        });
      },
    },
  },
});
