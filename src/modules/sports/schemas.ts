import { z } from "zod";

export const TSHIRT_SIZES = ["PP", "P", "M", "G", "GG", "XG"] as const;

export function formatRaceTimeMs(ms: number | null): string {
  if (!ms || ms <= 0) return "-";
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((n) => String(n).padStart(2, "0")).join(":");
}

export const createSportsCategorySchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid("Selecione um evento válido."),
  name: z.string().trim().min(2).max(120),
  modality: z.string().trim().min(2).max(80),
  distanceKm: z.number().positive().max(1000).optional(),
});

export const createSportsRegistrationSchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid("Selecione um evento válido."),
  categoryId: z.string().uuid("Selecione uma categoria."),
  athleteName: z.string().trim().min(2).max(160),
  athleteEmail: z.string().trim().email("E-mail inválido.").max(254).optional(),
  teamName: z.string().trim().max(120).optional(),
  tshirtSize: z.enum(TSHIRT_SIZES).optional(),
  bibNumber: z.number().int().positive().max(999999).optional(),
});

export const createPhotoGallerySchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid("Selecione um evento válido."),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1000).optional(),
  published: z.boolean().default(true),
});

export const createPhotoAssetSchema = z.object({
  organizationId: z.string().uuid(),
  galleryId: z.string().uuid(),
  title: z.string().trim().min(2).max(160),
  bibTag: z.string().trim().max(40).optional(),
  storagePath: z.string().trim().min(5).max(500),
  priceCents: z.number().int().nonnegative().max(10000000).default(0),
});
