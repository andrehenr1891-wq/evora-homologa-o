import { z } from "zod";

export const EVENT_STATUSES = [
  "draft",
  "planning",
  "pending_approval",
  "published",
  "in_progress",
  "completed",
  "cancelled",
  "postponed",
] as const;

export const EVENT_STATUS_LABELS: Record<(typeof EVENT_STATUSES)[number], string> = {
  draft: "Rascunho",
  planning: "Em planejamento",
  pending_approval: "Aguardando aprovação",
  published: "Publicado",
  in_progress: "Em andamento",
  completed: "Concluído",
  cancelled: "Cancelado",
  postponed: "Adiado",
};

export const EVENT_VISIBILITIES = ["private", "unlisted", "public"] as const;

export const TASK_STATUSES = ["todo", "in_progress", "blocked", "done", "cancelled"] as const;

export const TASK_PRIORITIES = ["low", "medium", "high", "urgent"] as const;

export const DOCUMENT_CATEGORIES = [
  "contract",
  "budget",
  "permit",
  "invoice",
  "media",
  "floorplan",
  "production",
  "other",
] as const;

export function slugifyEventTitle(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 160);
}

export const orgScopedSchema = z.object({
  organizationId: z.string().uuid("Organização inválida."),
});

export const eventScopedSchema = z.object({
  organizationId: z.string().uuid("Organização inválida."),
  eventId: z.string().uuid("Evento inválido."),
});

export const createEventSchema = z
  .object({
    organizationId: z.string().uuid("Organização inválida."),
    categoryId: z.string().uuid("Categoria inválida.").optional(),
    title: z.string().trim().min(2, "Informe ao menos 2 caracteres.").max(160),
    slug: z
      .string()
      .trim()
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Slug deve conter apenas letras minúsculas, números e hífens.",
      )
      .min(2)
      .max(160),
    description: z.string().trim().max(20000).optional(),
    startsAt: z.string().datetime({ offset: true }).optional(),
    endsAt: z.string().datetime({ offset: true }).optional(),
    capacity: z.number().int().positive().max(10000000).optional(),
    visibility: z.enum(EVENT_VISIBILITIES).default("public"),
    publishNow: z.boolean().default(true),
    bannerUrl: z.string().trim().url("URL do banner inválida.").max(500).optional(),
    featured: z.boolean().default(false),
    featuredTagline: z.string().trim().max(160).optional(),
  })
  .refine(
    (v) =>
      !v.startsAt || !v.endsAt || new Date(v.endsAt).getTime() >= new Date(v.startsAt).getTime(),
    { message: "A data de término deve ser igual ou posterior ao início." },
  );

export const updateEventStatusSchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid(),
  status: z.enum(EVENT_STATUSES),
});

export const createEventLocationSchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid(),
  name: z.string().trim().min(2).max(160),
  addressLine: z.string().trim().max(240).optional(),
  city: z.string().trim().max(120).optional(),
  state: z.string().trim().max(60).optional(),
  isOnline: z.boolean().default(false),
  onlineUrl: z.string().trim().url("URL inválida.").max(500).optional(),
});

export const createEventScheduleSchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid(),
  title: z.string().trim().min(2).max(160),
  startsAt: z.string().datetime({ offset: true }),
  endsAt: z.string().datetime({ offset: true }).optional(),
  locationName: z.string().trim().max(160).optional(),
  speakerOrOwner: z.string().trim().max(160).optional(),
});

export const createEventTaskSchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid(),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).optional(),
  priority: z.enum(TASK_PRIORITIES).default("medium"),
  dueAt: z.string().datetime({ offset: true }).optional(),
});

export const updateEventTaskStatusSchema = z.object({
  taskId: z.string().uuid(),
  status: z.enum(TASK_STATUSES),
});

export const createEventDocumentSchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid(),
  title: z.string().trim().min(2).max(160),
  category: z.enum(DOCUMENT_CATEGORIES).default("other"),
  storagePath: z.string().trim().min(5).max(500),
  mimeType: z.string().trim().max(120).optional(),
  sizeBytes: z.number().int().nonnegative().max(20971520).optional(),
});

export const updateEventHighlightSchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid(),
  bannerUrl: z.string().trim().url("URL de banner inválida.").max(500).nullable().optional(),
  featured: z.boolean(),
  featuredOrder: z.number().int().min(0).max(999).default(0),
  featuredTagline: z.string().trim().max(160).nullable().optional(),
});
