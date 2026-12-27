import { z } from "zod";

export const PRICING_MODES = ["quote_only", "fixed_from", "hourly"] as const;

export const MARKET_ORDER_STATUSES = [
  "quote_requested",
  "proposal_sent",
  "accepted",
  "in_progress",
  "completed",
  "declined",
  "cancelled",
] as const;

export function computeMarketplaceCommission(amountCents: number, commissionRateBps: number) {
  const commissionCents = Math.round((amountCents * commissionRateBps) / 10000);
  return {
    grossAmountCents: amountCents,
    commissionCents,
    sellerNetCents: amountCents - commissionCents,
  };
}

export const createListingSchema = z.object({
  organizationId: z.string().uuid(),
  categoryId: z.string().uuid("Selecione uma categoria válida."),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(5).max(4000),
  serviceRegion: z.string().trim().max(120).optional(),
  pricingMode: z.enum(PRICING_MODES).default("quote_only"),
  basePriceCents: z.number().int().nonnegative().max(10000000000).optional(),
  commissionRateBps: z.number().int().min(0).max(5000).default(0),
  published: z.boolean().default(true),
});

export const createMarketOrderSchema = z.object({
  buyerOrganizationId: z.string().uuid(),
  sellerOrganizationId: z.string().uuid(),
  listingId: z.string().uuid(),
  eventId: z.string().uuid().optional(),
  requestNotes: z.string().trim().min(5).max(2000),
});

export const sendProposalSchema = z.object({
  orderId: z.string().uuid(),
  proposedAmountCents: z.number().int().positive().max(10000000000),
  commissionRateBps: z.number().int().min(0).max(5000),
});

export const updateMarketOrderStatusSchema = z.object({
  orderId: z.string().uuid(),
  status: z.enum(MARKET_ORDER_STATUSES),
  termsAccepted: z.boolean().optional(),
});

export const createMarketReviewSchema = z.object({
  orderId: z.string().uuid(),
  buyerOrganizationId: z.string().uuid(),
  listingId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
});
