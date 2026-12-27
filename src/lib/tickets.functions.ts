import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  createCouponSchema,
  createTicketOrderSchema,
  createTicketTypeSchema,
  performCheckinSchema,
} from "@/modules/tickets/schemas";

export const getTicketsOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ organizationId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const [typesRes, couponsRes, ordersRes, checkinsRes, eventsRes, canManageRes, canCheckinRes] =
      await Promise.all([
        context.supabase
          .from("ticket_types")
          .select("*, events(title)")
          .eq("organization_id", data.organizationId)
          .order("created_at", { ascending: false }),
        context.supabase
          .from("coupons")
          .select("*, events(title)")
          .eq("organization_id", data.organizationId)
          .order("created_at", { ascending: false }),
        context.supabase
          .from("ticket_orders")
          .select("*, events(title), tickets(id, participant_name, status, checked_in_at)")
          .eq("organization_id", data.organizationId)
          .order("created_at", { ascending: false })
          .limit(50),
        context.supabase
          .from("checkins")
          .select("*, tickets(participant_name)")
          .eq("organization_id", data.organizationId)
          .order("checked_in_at", { ascending: false })
          .limit(50),
        context.supabase
          .from("events")
          .select("id, title")
          .eq("organization_id", data.organizationId)
          .order("title"),
        context.supabase.rpc("has_org_permission", {
          org: data.organizationId,
          perm_code: "tickets.manage",
        }),
        context.supabase.rpc("has_org_permission", {
          org: data.organizationId,
          perm_code: "tickets.checkin.manage",
        }),
      ]);

    if (typesRes.error) throw new Error("Não foi possível carregar os ingressos.");

    return {
      ticketTypes: typesRes.data ?? [],
      coupons: couponsRes.data ?? [],
      orders: ordersRes.data ?? [],
      checkins: checkinsRes.data ?? [],
      events: eventsRes.data ?? [],
      canManage: Boolean(canManageRes.data),
      canCheckin: Boolean(canCheckinRes.data),
    };
  });

export const createTicketType = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createTicketTypeSchema)
  .handler(async ({ context, data }) => {
    const { data: created, error } = await context.supabase
      .from("ticket_types")
      .insert({
        organization_id: data.organizationId,
        event_id: data.eventId,
        name: data.name,
        price_cents: data.priceCents,
        quantity_total: data.quantityTotal,
        max_per_order: data.maxPerOrder,
        show_remaining_stock: data.showRemainingStock,
        created_by: context.userId,
      })
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível criar o tipo de ingresso.");
    return { id: created.id };
  });

export const createCoupon = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createCouponSchema)
  .handler(async ({ context, data }) => {
    const payload: {
      organization_id: string;
      event_id: string;
      code: string;
      discount_type: string;
      discount_value: number;
      created_by: string;
      max_uses?: number;
    } = {
      organization_id: data.organizationId,
      event_id: data.eventId,
      code: data.code,
      discount_type: data.discountType,
      discount_value: data.discountValue,
      created_by: context.userId,
    };
    if (data.maxUses !== undefined) payload.max_uses = data.maxUses;

    const { data: created, error } = await context.supabase
      .from("coupons")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível criar o cupom.");
    return { id: created.id };
  });

export const createTicketOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createTicketOrderSchema)
  .handler(async ({ context, data }) => {
    const { data: result, error } = await context.supabase.rpc("create_ticket_order_and_issue", {
      p_event_id: data.eventId,
      p_ticket_type_id: data.ticketTypeId,
      p_quantity: data.quantity,
      p_buyer_name: data.buyerName,
      p_buyer_email: data.buyerEmail,
      p_participant_names: data.participantNames,
      ...(data.couponCode ? { p_coupon_code: data.couponCode } : {}),
    });

    if (error || !result) {
      throw new Error(error?.message || "Não foi possível processar o pedido.");
    }
    return result as {
      order_id: string;
      status: string;
      total_cents: number;
      issued_tokens: string[];
    };
  });

export const performTicketCheckin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(performCheckinSchema)
  .handler(async ({ context, data }) => {
    const { data: result, error } = await context.supabase.rpc("perform_ticket_checkin", {
      p_organization_id: data.organizationId,
      p_event_id: data.eventId,
      p_qr_token: data.qrToken,
      p_device_label: data.deviceLabel,
    });
    if (error || !result) {
      throw new Error(error?.message || "Não foi possível validar o check-in.");
    }
    return result as {
      result: string;
      ticket_id: string | null;
      participant_name: string | null;
    };
  });
