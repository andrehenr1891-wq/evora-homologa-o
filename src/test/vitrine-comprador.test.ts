import { describe, expect, it } from "vitest";
import { sanitizeEventHtml, stripHtmlToText } from "@/lib/sanitize-html";
import { updateEventHighlightSchema } from "@/modules/events/schemas";
import { buyerSignupSchema } from "@/modules/plans/schemas";
import { calculatePublicCheckoutTotal } from "@/modules/portal/checkout";

describe("Vitrine Pública, Banners & Jornada do Comprador", () => {
  it("calcula subtotal, desconto percentual/fixo e total no checkout público", () => {
    const noCoupon = calculatePublicCheckoutTotal({
      unitPriceCents: 10000,
      quantity: 2,
      coupon: null,
    });
    expect(noCoupon).toEqual({ subtotalCents: 20000, discountCents: 0, totalCents: 20000 });

    const percentCoupon = calculatePublicCheckoutTotal({
      unitPriceCents: 10000,
      quantity: 2,
      coupon: { valid: true, code: "VIP20", discount_type: "percent", discount_value: 20 },
    });
    expect(percentCoupon).toEqual({ subtotalCents: 20000, discountCents: 4000, totalCents: 16000 });

    const fixedCoupon = calculatePublicCheckoutTotal({
      unitPriceCents: 5000,
      quantity: 1,
      coupon: { valid: true, code: "MENOS80", discount_type: "fixed", discount_value: 8000 },
    });
    expect(fixedCoupon).toEqual({ subtotalCents: 5000, discountCents: 5000, totalCents: 0 });
  });

  it("permite cadastro ágil de comprador final sem exigir empresa e valida consentimentos", () => {
    const validBuyer = buyerSignupSchema.safeParse({
      fullName: "Carlos Participante",
      email: "carlos@exemplo.com.br",
      phone: "(31) 99999-8888",
      documentNumber: "",
      password: "Password@123",
      confirmPassword: "Password@123",
      acceptedTerms: true,
      acceptedPrivacy: true,
      acceptedCookies: true,
      acceptedCancellation: true,
    });
    expect(validBuyer.success).toBe(true);

    const invalidCpfBuyer = buyerSignupSchema.safeParse({
      fullName: "Carlos Participante",
      email: "carlos@exemplo.com.br",
      phone: "(31) 99999-8888",
      documentNumber: "11111111111",
      password: "Password@123",
      confirmPassword: "Password@123",
      acceptedTerms: true,
      acceptedPrivacy: true,
      acceptedCookies: true,
      acceptedCancellation: true,
    });
    expect(invalidCpfBuyer.success).toBe(false);
  });

  it("valida configuração de banner e destaque na Home", () => {
    expect(
      updateEventHighlightSchema.safeParse({
        organizationId: "11111111-1111-4111-8111-111111111111",
        eventId: "22222222-2222-4222-8222-222222222222",
        bannerUrl: "https://cdn.evora.events/banners/festival.jpg",
        featured: true,
        featuredOrder: 1,
        featuredTagline: "Últimos ingressos do 1º lote",
      }).success,
    ).toBe(true);
  });

  it("sanitiza HTML do editor rico preservando negrito, itálico, emoticons e removendo scripts", () => {
    const dirty =
      '<p><strong>Festival EVORA</strong> <em>2027</em> 🎉</p><script>alert(1)</script><img src="https://cdn.evora.events/foto.jpg" onerror="alert(2)" />';
    const clean = sanitizeEventHtml(dirty);
    expect(clean).toContain("<strong>Festival EVORA</strong>");
    expect(clean).toContain("<em>2027</em>");
    expect(clean).toContain("🎉");
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("onerror");
    expect(stripHtmlToText(clean)).toBe("Festival EVORA 2027 🎉");
  });
});
