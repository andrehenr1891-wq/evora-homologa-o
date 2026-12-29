import { describe, expect, it } from "vitest";
import {
  compareMarketplaceProposals,
  computeSupplierReliabilityScore,
} from "@/modules/market/ranking";
import { computeProductionProjectSummary } from "@/modules/production/readiness";

describe("FASE I — EVORA Market Pro & Production", () => {
  it("calcula score verificável de confiabilidade e bloqueia avaliações sem entregas concluídas", () => {
    const plat = computeSupplierReliabilityScore({
      averageRating: 4.8,
      reviewCount: 6,
      completedOrders: 10,
      totalOrders: 10,
      hasActiveCatalog: true,
    });
    expect(plat.score).toBeGreaterThanOrEqual(85);
    expect(plat.tier).toBe("platinum");

    const suspicious = computeSupplierReliabilityScore({
      averageRating: 5.0,
      reviewCount: 3,
      completedOrders: 0,
      totalOrders: 1,
      hasActiveCatalog: true,
    });
    expect(suspicious.score).toBeLessThan(30);
    expect(suspicious.breakdown.some((b) => b.includes("antifraude"))).toBe(true);
  });

  it("compara e ordena propostas por menor valor e histórico de entregas", () => {
    const result = compareMarketplaceProposals([
      {
        id: "p2",
        listingTitle: "Som & Luz",
        proposedAmountCents: 250_000,
        commissionCents: 25_000,
        status: "quoted",
        sellerCompletedOrders: 5,
      },
      {
        id: "p1",
        listingTitle: "Som & Luz",
        proposedAmountCents: 180_000,
        commissionCents: 18_000,
        status: "quoted",
        sellerCompletedOrders: 3,
      },
    ]);
    expect(result.bestPriceOrderId).toBe("p1");
    expect(result.ranked.map((r) => r.id)).toEqual(["p1", "p2"]);
  });

  it("resume prontidão e taxa de conclusão de projetos executivos", () => {
    const summary = computeProductionProjectSummary(
      [{ status: "completed" }, { status: "in_production" }],
      [{ status: "new" }, { status: "closed" }],
    );
    expect(summary).toEqual({
      totalProjects: 2,
      activeProjects: 1,
      completedProjects: 1,
      pendingRequests: 1,
      completionRatePercent: 50,
    });
  });
});
