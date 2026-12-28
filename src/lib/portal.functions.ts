import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabase } from "@/integrations/supabase/client";
import { checkRateLimit } from "@/lib/rate-limit";
import { publicCheckoutSchema, type PublicCouponDiscount } from "@/modules/portal/checkout";
import { maskStockQuantity, transferTicketSchema } from "@/modules/portal/schemas";

export const listFeaturedPublicEvents = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await supabase
    .from("events")
    .select(
      "id, title, slug, description, starts_at, banner_url, featured, featured_order, featured_tagline, event_categories(name), event_locations(city, state), ticket_types(price_cents, active)",
    )
    .eq("status", "published")
    .eq("visibility", "public")
    .order("featured", { ascending: false })
    .order("featured_order", { ascending: true })
    .order("starts_at", { ascending: true, nullsFirst: false })
    .limit(6);

  if (error) return [];
  return data ?? [];
});

export const listPublishedPublicEvents = createServerFn({ method: "GET" }).handler(async () => {
  const [eventsRes, categoriesRes] = await Promise.all([
    supabase
      .from("events")
      .select(
        "id, title, slug, description, starts_at, ends_at, banner_url, featured, featured_order, featured_tagline, event_categories(id, name, slug), event_locations(city, state), ticket_types(price_cents, active)",
      )
      .eq("status", "published")
      .eq("visibility", "public")
      .order("featured", { ascending: false })
      .order("starts_at", { ascending: true, nullsFirst: false })
      .limit(100),
    supabase.from("event_categories").select("id, name, slug").eq("active", true).order("name"),
  ]);

  if (eventsRes.error) throw new Error("Não foi possível carregar os eventos públicos.");

  return {
    events: eventsRes.data ?? [],
    categories: categoriesRes.data ?? [],
  };
});

export const getPublicEventBySlug = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().trim().min(2).max(160) }))
  .handler(async ({ data }) => {
    const { data: event, error } = await supabase
      .from("events")
      .select("*, event_categories(name)")
      .eq("slug", data.slug)
      .eq("status", "published")
      .eq("visibility", "public")
      .maybeSingle();

    if (error || !event) return null;

    const [locationsRes, schedulesRes, ticketsRes, galleriesRes] = await Promise.all([
      supabase.from("event_locations").select("*").eq("event_id", event.id),
      supabase
        .from("event_schedules")
        .select("*")
        .eq("event_id", event.id)
        .order("starts_at")
        .order("sort_order"),
      supabase
        .from("ticket_types")
        .select(
          "id, name, description, price_cents, max_per_order, show_remaining_stock, quantity_total, quantity_sold",
        )
        .eq("event_id", event.id)
        .eq("active", true)
        .order("price_cents"),
      supabase
        .from("photo_galleries")
        .select("id, title, description, photo_assets(id, title, bib_tag, price_cents)")
        .eq("event_id", event.id)
        .eq("published", true),
    ]);

    return {
      event,
      locations: locationsRes.data ?? [],
      schedules: schedulesRes.data ?? [],
      ticketTypes: (ticketsRes.data ?? []).map((tt) => ({
        id: tt.id,
        name: tt.name,
        description: tt.description,
        price_cents: tt.price_cents,
        max_per_order: tt.max_per_order,
        remainingStock: maskStockQuantity(
          tt.show_remaining_stock,
          tt.quantity_total,
          tt.quantity_sold,
        ),
      })),
      galleries: galleriesRes.data ?? [],
    };
  });

export const validatePublicCoupon = createServerFn({ method: "POST" })
  .validator(z.object({ eventId: z.string().uuid(), code: z.string().trim().min(1).max(40) }))
  .handler(async ({ data }) => {
    const rl = checkRateLimit(`coupon:${data.eventId}`, 20, 60_000);
    if (!rl.allowed) {
      return {
        valid: false,
        reason: `Muitas tentativas de cupom. Aguarde ${rl.retryAfterSeconds}s.`,
      } satisfies PublicCouponDiscount;
    }

    const { data: res, error } = await supabase.rpc("validate_public_coupon", {
      p_event_id: data.eventId,
      p_code: data.code,
    });
    if (error)
      return {
        valid: false,
        reason: "Não foi possível validar o cupom.",
      } satisfies PublicCouponDiscount;
    return (res as unknown as PublicCouponDiscount) ?? { valid: false };
  });

export const checkoutPublicTicketOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(publicCheckoutSchema)
  .handler(async ({ context, data }) => {
    const rl = checkRateLimit(`checkout:${context.userId}`, 10, 60_000);
    if (!rl.allowed) {
      throw new Error(`Limite de tentativas atingido. Aguarde ${rl.retryAfterSeconds}s.`);
    }

    const { data: result, error } = await context.supabase.rpc("create_ticket_order_and_issue", {
      p_event_id: data.eventId,
      p_ticket_type_id: data.ticketTypeId,
      p_quantity: data.quantity,
      p_buyer_name: data.buyerName,
      p_buyer_email: data.buyerEmail,
      p_participant_names: data.participantNames,
      ...(data.couponCode ? { p_coupon_code: data.couponCode } : {}),
    });

    if (error) {
      throw new Error(error.message || "Não foi possível concluir a emissão do ingresso.");
    }
    return result as {
      order_id?: string;
      status?: string;
      total_cents?: number;
      issued_tokens?: string[];
    };
  });

export const listMyTicketsWallet = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: orders, error } = await context.supabase
      .from("ticket_orders")
      .select(
        "id, status, total_cents, created_at, events(id, title, slug, starts_at), tickets(id, participant_name, participant_email, status, checked_in_at, ticket_types(name))",
      )
      .eq("buyer_user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw new Error("Não foi possível carregar sua carteira de ingressos.");
    return orders ?? [];
  });

export const transferMyTicket = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(transferTicketSchema)
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.rpc("transfer_ticket_ownership", {
      p_ticket_id: data.ticketId,
      p_new_participant_name: data.participantName,
      p_new_participant_email: data.participantEmail,
    });
    if (error) throw new Error(error.message || "Não foi possível transferir o ingresso.");
    return { ok: true };
  });
