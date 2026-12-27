import { z } from "zod";

export const CRM_ACTIVITY_TYPES = ["call", "meeting", "email", "note"] as const;
export const CRM_PROPOSAL_STATUSES = [
  "draft",
  "sent",
  "negotiating",
  "accepted",
  "rejected",
] as const;
export const SERVICE_REQUEST_STATUSES = [
  "new",
  "qualified",
  "meeting_scheduled",
  "proposal_sent",
  "negotiating",
  "contracted",
  "lost",
  "completed",
] as const;
export const PRODUCTION_PROJECT_STATUSES = [
  "kickoff",
  "in_production",
  "delivered",
  "closed",
] as const;

export const createServiceRequestSchema = z.object({
  organizationId: z.string().uuid(),
  serviceId: z.string().uuid().optional(),
  eventId: z.string().uuid().optional(),
  title: z.string().trim().min(2).max(160),
  brief: z.string().trim().min(5).max(4000),
});

export const createProductionProjectSchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid().optional(),
  requestId: z.string().uuid().optional(),
  title: z.string().trim().min(2).max(160),
  scopeSummary: z.string().trim().max(2000).optional(),
});

export const createCrmActivitySchema = z.object({
  leadId: z.string().uuid(),
  activityType: z.enum(CRM_ACTIVITY_TYPES),
  summary: z.string().trim().min(2).max(2000),
});

export const createCrmProposalSchema = z.object({
  leadId: z.string().uuid(),
  title: z.string().trim().min(2).max(160),
  amountCents: z.number().int().nonnegative().max(10000000000),
  notes: z.string().trim().max(2000).optional(),
});
