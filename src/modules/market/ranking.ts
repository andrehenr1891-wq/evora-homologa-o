export interface SupplierReliabilityResult {
  score: number;
  tier: "platinum" | "gold" | "standard";
  breakdown: string[];
}

/**
 * Computes a transparent, anti-manipulation supplier reliability score (0-100)
 * grounded in completed deliveries, verified reviews, and active catalog presence.
 */
export function computeSupplierReliabilityScore(params: {
  averageRating: number;
  reviewCount: number;
  completedOrders: number;
  totalOrders: number;
  hasActiveCatalog: boolean;
}): SupplierReliabilityResult {
  const breakdown: string[] = [];
  let score = 0;

  // 1. Delivery completion track record (up to 35 pts)
  if (params.totalOrders > 0) {
    const completionRatio = Math.min(1, params.completedOrders / params.totalOrders);
    const deliveryPts = Math.round(completionRatio * 35);
    score += deliveryPts;
    breakdown.push(
      `Entregas concluídas: ${params.completedOrders}/${params.totalOrders} (+${deliveryPts} pts)`,
    );
  }

  // 2. Verified rating weighted by completed orders (anti-fake-review guard: max 40 pts)
  if (params.reviewCount > 0 && params.completedOrders > 0) {
    const safeRating = Math.max(0, Math.min(5, params.averageRating));
    const ratingPts = Math.round((safeRating / 5) * 40);
    score += ratingPts;
    breakdown.push(`Avaliação verificada: ${safeRating.toFixed(1)}/5 (+${ratingPts} pts)`);
  } else if (params.reviewCount > 0 && params.completedOrders === 0) {
    breakdown.push("Avaliações sem entregas concluídas não pontuam (proteção antifraude)");
  }

  // 3. Review volume (up to 15 pts)
  const volumePts = Math.min(15, params.reviewCount * 3);
  if (volumePts > 0) {
    score += volumePts;
    breakdown.push(`Volume de avaliações: ${params.reviewCount} (+${volumePts} pts)`);
  }

  // 4. Active catalog / documentation (10 pts)
  if (params.hasActiveCatalog) {
    score += 10;
    breakdown.push("Catálogo ativo e publicado (+10 pts)");
  }

  const clamped = Math.max(0, Math.min(100, score));
  const tier = clamped >= 85 ? "platinum" : clamped >= 65 ? "gold" : "standard";
  return { score: clamped, tier, breakdown };
}

export interface ComparableProposal {
  id: string;
  listingTitle: string;
  proposedAmountCents: number;
  commissionCents: number;
  status: string;
  sellerCompletedOrders: number;
}

export function compareMarketplaceProposals(proposals: ReadonlyArray<ComparableProposal>): {
  bestPriceOrderId: string | null;
  ranked: ComparableProposal[];
} {
  const valid = proposals.filter((p) => p.proposedAmountCents > 0);
  if (valid.length === 0) {
    return { bestPriceOrderId: null, ranked: [] };
  }

  const sortedByPrice = [...valid].sort((a, b) => a.proposedAmountCents - b.proposedAmountCents);
  const bestPriceOrderId = sortedByPrice[0]?.id ?? null;

  const ranked = [...valid].sort((a, b) => {
    if (a.proposedAmountCents !== b.proposedAmountCents) {
      return a.proposedAmountCents - b.proposedAmountCents;
    }
    return b.sellerCompletedOrders - a.sellerCompletedOrders;
  });

  return { bestPriceOrderId, ranked };
}
