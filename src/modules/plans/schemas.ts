import { z } from "zod";

export const BILLING_INTERVALS = ["monthly", "yearly", "custom"] as const;
export const SUBSCRIPTION_STATUSES = ["active", "trialing", "past_due", "cancelled"] as const;

export function isValidCpfOrCnpj(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 11) {
    if (/^(\d)\1{10}$/.test(digits)) return false;
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += Number(digits[i]) * (10 - i);
    let check1 = (sum * 10) % 11;
    if (check1 === 10) check1 = 0;
    if (check1 !== Number(digits[9])) return false;

    sum = 0;
    for (let i = 0; i < 10; i++) sum += Number(digits[i]) * (11 - i);
    let check2 = (sum * 10) % 11;
    if (check2 === 10) check2 = 0;
    return check2 === Number(digits[10]);
  }

  if (digits.length === 14) {
    if (/^(\d)\1{13}$/.test(digits)) return false;
    const weights1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const weights2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let sum = 0;
    for (let i = 0; i < 12; i++) sum += Number(digits[i]) * weights1[i]!;
    const rem1 = sum % 11;
    const check1 = rem1 < 2 ? 0 : 11 - rem1;
    if (check1 !== Number(digits[12])) return false;

    sum = 0;
    for (let i = 0; i < 13; i++) sum += Number(digits[i]) * weights2[i]!;
    const rem2 = sum % 11;
    const check2 = rem2 < 2 ? 0 : 11 - rem2;
    return check2 === Number(digits[13]);
  }

  return false;
}

export const fullSignupSchema = z
  .object({
    fullName: z.string().trim().min(3, "Informe seu nome completo.").max(120),
    email: z.string().trim().email("E-mail inválido.").max(254),
    phone: z
      .string()
      .trim()
      .refine((v) => v.replace(/\D/g, "").length >= 10, "Informe um telefone/WhatsApp válido."),
    companyName: z.string().trim().min(2, "Informe a empresa ou produtora.").max(160),
    documentNumber: z.string().trim().refine(isValidCpfOrCnpj, "Informe um CPF ou CNPJ válido."),
    password: z.string().min(8, "A senha deve ter pelo menos 8 caracteres.").max(128),
    confirmPassword: z.string(),
    acceptedTerms: z.literal(true, {
      error: "É obrigatório concordar com os Termos de Uso.",
    }),
    acceptedPrivacy: z.literal(true, {
      error: "É obrigatório concordar com a Política de Privacidade.",
    }),
    acceptedCookies: z.literal(true, {
      error: "É obrigatório concordar com a Política de Cookies.",
    }),
    acceptedCancellation: z.literal(true, {
      error: "É obrigatório concordar com a Política de Cancelamento.",
    }),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "As senhas não coincidem.",
    path: ["confirmPassword"],
  });

export const buyerSignupSchema = z
  .object({
    fullName: z.string().trim().min(3, "Informe seu nome completo.").max(120),
    email: z.string().trim().email("E-mail inválido.").max(254),
    phone: z
      .string()
      .trim()
      .refine((v) => v.replace(/\D/g, "").length >= 10, "Informe um telefone/WhatsApp válido."),
    documentNumber: z
      .string()
      .trim()
      .optional()
      .refine(
        (v) => !v || v.length === 0 || isValidCpfOrCnpj(v),
        "Se informado, o CPF ou CNPJ deve ser válido.",
      ),
    password: z.string().min(8, "A senha deve ter pelo menos 8 caracteres.").max(128),
    confirmPassword: z.string(),
    acceptedTerms: z.literal(true, {
      error: "É obrigatório concordar com os Termos de Uso.",
    }),
    acceptedPrivacy: z.literal(true, {
      error: "É obrigatório concordar com a Política de Privacidade.",
    }),
    acceptedCookies: z.literal(true, {
      error: "É obrigatório concordar com a Política de Cookies.",
    }),
    acceptedCancellation: z.literal(true, {
      error: "É obrigatório concordar com a Política de Cancelamento.",
    }),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "As senhas não coincidem.",
    path: ["confirmPassword"],
  });

export const upsertPlanSchema = z.object({
  id: z.string().uuid().optional(),
  code: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Código do plano inválido."),
  name: z.string().trim().min(2).max(80),
  tagline: z.string().trim().max(160).default(""),
  description: z.string().trim().max(1000).optional(),
  priceCents: z.number().int().nonnegative().nullable(),
  billingInterval: z.enum(BILLING_INTERVALS).default("monthly"),
  isCustomPrice: z.boolean().default(false),
  highlighted: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(9999).default(10),
  active: z.boolean().default(true),
  features: z.array(z.string().trim().min(1)).default([]),
});

export const createSubscriptionSchema = z.object({
  organizationId: z.string().uuid("Selecione uma organização."),
  planId: z.string().uuid("Selecione um plano."),
  subscriberUserId: z.string().uuid().optional(),
  status: z.enum(SUBSCRIPTION_STATUSES).default("active"),
  notes: z.string().trim().max(500).optional(),
});
