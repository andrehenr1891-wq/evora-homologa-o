import { z } from "zod";
export const organizationName = z
  .string()
  .trim()
  .min(2, "Informe pelo menos 2 caracteres.")
  .max(120, "Use até 120 caracteres.");
export const createOrganizationSchema = z.object({ name: organizationName });
export const renameOrganizationSchema = z.object({ id: z.uuid(), name: organizationName });
