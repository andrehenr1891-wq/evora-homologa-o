import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  computeMarketplaceCommission,
  createListingSchema,
  createMarketOrderSchema,
  createMarketReviewSchema,
  sendProposalSchema,
  updateMarketOrderStatusSchema,
} from "@/modules/market/schemas";

export const getMarketOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ organizationId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const [categoriesRes, listingsRes, ordersRes, eventsRes, canManageRes] = await Promise.all([
      context.supabase.from("marketplace_categories").select("*").eq("active", true).order("name"),
      context.supabase
        .from("marketplace_listings")
        .select("*, marketplace_categories(name), organizations(name)")
        .or(`published.eq.true,organization_id.eq.${data.organizationId}`)
        .order("created_at", { ascending: false })
        .limit(100),
      context.supabase
        .from("marketplace_orders")
        .select("*, marketplace_listings(title), events(title)")
        .or(
          `buyer_organization_id.eq.${data.organizationId},seller_organization_id.eq.${data.organizationId}`,
        )
        .order("created_at", { ascending: false })
        .limit(100),
      context.supabase
        .from("events")
        .select("id, title")
        .eq("organization_id", data.organizationId)
        .order("title"),
      context.supabase.rpc("has_org_permission", {
        org: data.organizationId,
        perm_code: "marketplace.manage",
      }),
    ]);

    if (categoriesRes.error || listingsRes.error || ordersRes.error) {
      throw new Error("Não foi possível carregar o EVORA Market.");
    }

    return {
      categories: categoriesRes.data ?? [],
      listings: listingsRes.data ?? [],
      orders: ordersRes.data ?? [],
      events: eventsRes.data ?? [],
      canManage: Boolean(canManageRes.data),
    };
  });

export const createMarketplaceListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createListingSchema)
  .handler(async ({ context, data }) => {
    const payload: {
      organization_id: string;
      category_id: string;
      title: string;
      description: string;
      pricing_mode: string;
      commission_rate_bps: number;
      published: boolean;
      created_by: string;
      service_region?: string;
      base_price_cents?: number;
    } = {
      organization_id: data.organizationId,
      category_id: data.categoryId,
      title: data.title,
      description: data.description,
      pricing_mode: data.pricingMode,
      commission_rate_bps: data.commissionRateBps,
      published: data.published,
      created_by: context.userId,
    };
    if (data.serviceRegion) payload.service_region = data.serviceRegion;
    if (data.basePriceCents !== undefined) payload.base_price_cents = data.basePriceCents;

    const { data: created, error } = await context.supabase
      .from("marketplace_listings")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível publicar o serviço no Market.");
    return { id: created.id };
  });

export const createMarketplaceOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createMarketOrderSchema)
  .handler(async ({ context, data }) => {
    const payload: {
      buyer_organization_id: string;
      seller_organization_id: string;
      listing_id: string;
      request_notes: string;
      created_by: string;
      event_id?: string;
    } = {
      buyer_organization_id: data.buyerOrganizationId,
      seller_organization_id: data.sellerOrganizationId,
      listing_id: data.listingId,
      request_notes: data.requestNotes,
      created_by: context.userId,
    };
    if (data.eventId) payload.event_id = data.eventId;

    const { data: created, error } = await context.supabase
      .from("marketplace_orders")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível solicitar o orçamento no Market.");
    return { id: created.id };
  });

export const sendMarketplaceProposal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(sendProposalSchema)
  .handler(async ({ context, data }) => {
    const { commissionCents } = computeMarketplaceCommission(
      data.proposedAmountCents,
      data.commissionRateBps,
    );
    const { error } = await context.supabase
      .from("marketplace_orders")
      .update({
        proposed_amount_cents: data.proposedAmountCents,
        commission_rate_bps: data.commissionRateBps,
        commission_amount_cents: commissionCents,
        status: "proposal_sent",
      })
      .eq("id", data.orderId);
    if (error) throw new Error("Não foi possível enviar a proposta.");
    return { ok: true };
  });

export const updateMarketplaceOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(updateMarketOrderStatusSchema)
  .handler(async ({ context, data }) => {
    if (data.status === "accepted" && !data.termsAccepted) {
      throw new Error("Aceite as regras de comissão antes de confirmar a contratação.");
    }
    const payload: { status: string; terms_accepted?: boolean } = { status: data.status };
    if (data.termsAccepted !== undefined) payload.terms_accepted = data.termsAccepted;

    const { error } = await context.supabase
      .from("marketplace_orders")
      .update(payload)
      .eq("id", data.orderId);
    if (error) throw new Error("Não foi possível atualizar o pedido.");
    return { ok: true };
  });

export const createMarketplaceReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createMarketReviewSchema)
  .handler(async ({ context, data }) => {
    const payload: {
      order_id: string;
      buyer_organization_id: string;
      listing_id: string;
      rating: number;
      created_by: string;
      comment?: string;
    } = {
      order_id: data.orderId,
      buyer_organization_id: data.buyerOrganizationId,
      listing_id: data.listingId,
      rating: data.rating,
      created_by: context.userId,
    };
    if (data.comment) payload.comment = data.comment;

    const { data: created, error } = await context.supabase
      .from("marketplace_reviews")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível registrar a avaliação.");
    return { id: created.id };
  });
