import { describe, expect, it } from "vitest";
import {
  evaluateAiUsageQuota,
  generateSmartBudgetEstimate,
  requiresHumanApprovalForAction,
  resolveAiProviderConfig,
} from "@/modules/ai/copilot";

describe("FASE J — EVORA AI Copilot & Orçamento Inteligente", () => {
  it("exige autorização humana para ações financeiras, contratuais, exclusões e disparos", () => {
    expect(requiresHumanApprovalForAction("read_analysis")).toBe(false);
    expect(requiresHumanApprovalForAction("suggest_tasks")).toBe(false);
    expect(requiresHumanApprovalForAction("financial_mutation")).toBe(true);
    expect(requiresHumanApprovalForAction("contract_approval")).toBe(true);
    expect(requiresHumanApprovalForAction("record_deletion")).toBe(true);
    expect(requiresHumanApprovalForAction("bulk_dispatch")).toBe(true);
  });

  it("controla cota mensal de tokens e verifica credencial de provedor sem simular", () => {
    expect(evaluateAiUsageQuota(50_000, 100_000)).toEqual({
      allowed: true,
      remainingTokens: 50_000,
      usagePercent: 50,
    });
    expect(evaluateAiUsageQuota(100_000, 100_000).allowed).toBe(false);
    expect(evaluateAiUsageQuota(999_999, -1).allowed).toBe(true);

    const cfg = resolveAiProviderConfig("gemini");
    expect(cfg.envVar).toBe("GEMINI_API_KEY");
    expect(typeof cfg.configured).toBe("boolean");
  });

  it("gera estimativa paramétrica de orçamento por tipo de evento", () => {
    const est = generateSmartBudgetEstimate({
      eventType: "sports",
      estimatedAttendees: 1000,
      availableBudgetCents: 10_000_000,
    });
    expect(est.perAttendeeCents).toBe(10_000);
    expect(est.allocations.reduce((acc, a) => acc + a.percentage, 0)).toBe(100);
    expect(est.allocations.every((a) => a.basis === "estimativa_parametrica")).toBe(true);
  });
});
