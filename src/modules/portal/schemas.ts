import { z } from "zod";

export function maskStockQuantity(
  showRemainingStock: boolean,
  quantityTotal: number,
  quantitySold: number,
): number | null {
  if (!showRemainingStock) return null;
  return Math.max(0, quantityTotal - quantitySold);
}

export const transferTicketSchema = z.object({
  ticketId: z.string().uuid("Ingresso inválido."),
  participantName: z.string().trim().min(2, "Informe o nome do novo titular.").max(160),
  participantEmail: z.string().trim().email("E-mail inválido.").max(254),
});
