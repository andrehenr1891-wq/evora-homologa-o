import { z } from "zod";

export const COUPON_DISCOUNT_TYPES = ["percent_bps", "fixed_cents"] as const;

export const createTicketTypeSchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid("Selecione um evento válido."),
  name: z.string().trim().min(2).max(120),
  priceCents: z.number().int().nonnegative().max(1000000000),
  quantityTotal: z.number().int().positive().max(1000000),
  maxPerOrder: z.number().int().min(1).max(50).default(5),
  showRemainingStock: z.boolean().default(false),
});

export const createCouponSchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid("Selecione um evento válido."),
  code: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .transform((v) => v.toUpperCase()),
  discountType: z.enum(COUPON_DISCOUNT_TYPES),
  discountValue: z.number().int().positive().max(100000000),
  maxUses: z.number().int().positive().optional(),
});

export const createTicketOrderSchema = z.object({
  eventId: z.string().uuid("Selecione um evento válido."),
  ticketTypeId: z.string().uuid("Selecione um ingresso válido."),
  quantity: z.number().int().min(1).max(20),
  buyerName: z.string().trim().min(2).max(160),
  buyerEmail: z.string().trim().email("E-mail inválido.").max(254),
  participantNames: z.array(z.string().trim().min(2).max(160)).min(1).max(20),
  couponCode: z.string().trim().max(40).optional(),
});

export const performCheckinSchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid("Selecione um evento válido."),
  qrToken: z.string().trim().min(8, "Token QR inválido.").max(200),
  deviceLabel: z.string().trim().min(1).max(80).default("web"),
});
