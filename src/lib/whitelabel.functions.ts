import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { organizationBrandingSchema } from "@/modules/payments/webhooks";

export const getOrganizationBranding = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ organizationId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { data: row, error } = await context.supabase
      .from("organization_branding")
      .select("*")
      .eq("organization_id", data.organizationId)
      .maybeSingle();

    if (error) {
      throw new Error("Não foi possível carregar as configurações de White-label.");
    }
    return row ?? null;
  });

export const upsertOrganizationBranding = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(organizationBrandingSchema)
  .handler(async ({ context, data }) => {
    const { data: row, error } = await context.supabase
      .from("organization_branding")
      .upsert(
        {
          organization_id: data.organizationId,
          brand_name: data.brandName ?? null,
          custom_domain: data.customDomain ?? null,
          primary_color: data.primaryColor,
          accent_color: data.accentColor,
          logo_url: data.logoUrl ?? null,
          whitelabel_enabled: data.whitelabelEnabled,
          updated_by: context.userId,
        },
        { onConflict: "organization_id" },
      )
      .select("*")
      .single();

    if (error || !row) {
      throw new Error(error?.message ?? "Sem permissão ou erro ao salvar identidade White-label.");
    }

    return row;
  });

export const listWebhookEvents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("payment_webhook_events")
      .select("*")
      .order("received_at", { ascending: false })
      .limit(50);

    if (error) {
      throw new Error("Acesso restrito ou erro ao consultar webhooks de pagamento.");
    }
    return data ?? [];
  });
