import { z } from "zod";

export const SUPPLIER_ENGAGEMENT_STATUSES = [
  "requested",
  "quoted",
  "approved",
  "contracted",
  "in_delivery",
  "completed",
  "cancelled",
] as const;

export const SPONSORSHIP_CONTRACT_STATUSES = [
  "prospecting",
  "proposal_sent",
  "negotiating",
  "signed",
  "cancelled",
] as const;

export const DELIVERABLE_STATUSES = ["pending", "in_progress", "delivered", "approved"] as const;

export const createSupplierSchema = z.object({
  organizationId: z.string().uuid(),
  name: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(80),
  email: z.string().trim().email("E-mail inválido.").max(254).optional(),
  phone: z.string().trim().max(40).optional(),
  serviceRegion: z.string().trim().max(120).optional(),
});

export const createEngagementSchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid("Selecione um evento válido."),
  supplierId: z.string().uuid("Selecione um fornecedor válido."),
  serviceDescription: z.string().trim().min(2).max(240),
  quotedAmountCents: z.number().int().nonnegative().max(10000000000).optional(),
});

export const updateEngagementStatusSchema = z.object({
  engagementId: z.string().uuid(),
  status: z.enum(SUPPLIER_ENGAGEMENT_STATUSES),
});

export const createSponsorSchema = z.object({
  organizationId: z.string().uuid(),
  name: z.string().trim().min(2).max(160),
  contactName: z.string().trim().max(120).optional(),
  contactEmail: z.string().trim().email("E-mail inválido.").max(254).optional(),
  segment: z.string().trim().max(80).optional(),
});

export const createSponsorshipContractSchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid("Selecione um evento válido."),
  sponsorId: z.string().uuid("Selecione um patrocinador válido."),
  packageName: z.string().trim().min(2).max(120),
  amountCents: z.number().int().nonnegative().max(10000000000),
});

export const updateContractStatusSchema = z.object({
  contractId: z.string().uuid(),
  status: z.enum(SPONSORSHIP_CONTRACT_STATUSES),
});

export const createDeliverableSchema = z.object({
  organizationId: z.string().uuid(),
  contractId: z.string().uuid(),
  title: z.string().trim().min(2).max(160),
});

export const updateDeliverableStatusSchema = z.object({
  deliverableId: z.string().uuid(),
  status: z.enum(DELIVERABLE_STATUSES),
});
