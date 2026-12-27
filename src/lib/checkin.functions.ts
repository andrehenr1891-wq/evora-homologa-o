import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { syncOfflineCheckinsSchema, type OfflineRosterEntry } from "@/modules/checkin/offline";

export const getFieldCheckinContext = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ organizationId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const [eventsRes, devicesRes, syncLogsRes] = await Promise.all([
      context.supabase
        .from("events")
        .select("id, title")
        .eq("organization_id", data.organizationId)
        .order("title"),
      context.supabase
        .from("checkin_devices")
        .select("*, events(title)")
        .eq("organization_id", data.organizationId)
        .order("last_synced_at", { ascending: false })
        .limit(20),
      context.supabase
        .from("checkin_sync_logs")
        .select("*, events(title)")
        .eq("organization_id", data.organizationId)
        .order("synced_at", { ascending: false })
        .limit(20),
    ]);

    if (eventsRes.error) throw new Error("Não foi possível carregar o credenciamento.");

    return {
      events: eventsRes.data ?? [],
      devices: devicesRes.data ?? [],
      syncLogs: syncLogsRes.data ?? [],
    };
  });

export const downloadEventCheckinRoster = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ organizationId: z.string().uuid(), eventId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { data: roster, error } = await context.supabase.rpc("get_event_checkin_roster", {
      p_organization_id: data.organizationId,
      p_event_id: data.eventId,
    });
    if (error) throw new Error("Sem permissão para sincronizar a lista de credenciamento.");
    return (roster ?? []) as OfflineRosterEntry[];
  });

export const syncOfflineCheckinBatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(syncOfflineCheckinsSchema)
  .handler(async ({ context, data }) => {
    const { data: result, error } = await context.supabase.rpc("sync_offline_checkins", {
      p_organization_id: data.organizationId,
      p_event_id: data.eventId,
      p_device_label: data.deviceLabel,
      p_entries: data.entries,
    });
    if (error || !result) {
      throw new Error(error?.message || "Falha ao sincronizar lote offline.");
    }
    return result as {
      total_submitted: number;
      accepted_count: number;
      duplicate_count: number;
      invalid_count: number;
    };
  });
