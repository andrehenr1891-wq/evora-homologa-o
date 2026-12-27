import { describe, expect, it } from "vitest";
import { fullSignupSchema, isValidCpfOrCnpj, upsertPlanSchema } from "@/modules/plans/schemas";

describe("Dynamic Plans and Complete Signup validation", () => {
  it("validates valid CPF and CNPJ check digits and rejects invalid sequences", () => {
    expect(isValidCpfOrCnpj("52998224725")).toBe(true);
    expect(isValidCpfOrCnpj("11.222.333/0001-81")).toBe(true);
    expect(isValidCpfOrCnpj("11111111111")).toBe(false);
    expect(isValidCpfOrCnpj("12345678900")).toBe(false);
  });

  it("requires complete data and all 4 legal acceptances on signup", () => {
    const missingConsent = fullSignupSchema.safeParse({
      fullName: "Maria Oliveira",
      email: "maria@example.com",
      phone: "31999998888",
      companyName: "Produtora BH",
      documentNumber: "52998224725",
      password: "StrongPassword!123",
      confirmPassword: "StrongPassword!123",
      acceptedTerms: true,
      acceptedPrivacy: true,
      acceptedCookies: false,
      acceptedCancellation: true,
    });
    expect(missingConsent.success).toBe(false);

    const valid = fullSignupSchema.safeParse({
      fullName: "Maria Oliveira",
      email: "maria@example.com",
      phone: "31999998888",
      companyName: "Produtora BH",
      documentNumber: "52998224725",
      password: "StrongPassword!123",
      confirmPassword: "StrongPassword!123",
      acceptedTerms: true,
      acceptedPrivacy: true,
      acceptedCookies: true,
      acceptedCancellation: true,
    });
    expect(valid.success).toBe(true);
  });

  it("validates plan upsert payload", () => {
    expect(
      upsertPlanSchema.safeParse({
        code: "enterprise-plus",
        name: "Enterprise Plus",
        priceCents: 49900,
        billingInterval: "monthly",
        features: ["Todos os módulos"],
      }).success,
    ).toBe(true);
  });
});
