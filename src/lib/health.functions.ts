import { createServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";

export const getSystemHealthStatus = createServerFn({ method: "GET" }).handler(async () => {
  const startedAt = Date.now();
  const { error } = await supabase.from("plans").select("id").limit(1);

  return {
    status: error ? "degraded" : "healthy",
    databaseConnected: !error,
    latencyMs: Date.now() - startedAt,
    checkedAt: new Date().toISOString(),
    integrations: {
      asaasConfigured: Boolean(process.env["ASAAS_API_KEY"]),
      mercadopagoConfigured: Boolean(process.env["MERCADOPAGO_ACCESS_TOKEN"]),
      stripeConfigured: Boolean(process.env["STRIPE_SECRET_KEY"]),
      aiProviderConfigured: Boolean(
        process.env["LOVABLE_API_KEY"] ||
        process.env["GEMINI_API_KEY"] ||
        process.env["OPENAI_API_KEY"],
      ),
    },
  };
});
