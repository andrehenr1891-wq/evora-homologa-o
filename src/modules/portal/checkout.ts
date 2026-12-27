import { z } from "zod";

export const publicCheckoutSchema = z.object({
  eventId: z.string().uuid(),
  ticketTypeId: z.string().uuid(),
  quantity: z.number().int().min(1).max(20),
  buyerName: z.string().trim().min(2, "Informe o nome do comprador.").max(120),
  buyerEmail: z.string().trim().email("Informe um e-mail válido.").max(254),
  participantNames: z
    .array(z.string().trim().min(2, "Informe o nome de cada participante.").max(120))
    .min(1),
  couponCode: z.string().trim().max(40).optional(),
});

export interface PublicCouponDiscount {
  valid: boolean;
  code?: string;
  discount_type?: "percent" | "fixed";
  discount_value?: number;
  reason?: string;
}

export function calculatePublicCheckoutTotal(params: {
  unitPriceCents: number;
  quantity: number;
  coupon?: PublicCouponDiscount | null;
}): {
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
} {
  const subtotalCents = Math.max(0, params.unitPriceCents) * Math.max(1, params.quantity);
  let discountCents = 0;

  if (params.coupon?.valid && typeof params.coupon.discount_value === "number") {
    if (params.coupon.discount_type === "percent") {
      discountCents = Math.round(
        (subtotalCents * Math.min(100, Math.max(0, params.coupon.discount_value))) / 100,
      );
    } else if (params.coupon.discount_type === "fixed") {
      discountCents = Math.min(subtotalCents, Math.max(0, params.coupon.discount_value));
    }
  }

  return {
    subtotalCents,
    discountCents,
    totalCents: Math.max(0, subtotalCents - discountCents),
  };
}
