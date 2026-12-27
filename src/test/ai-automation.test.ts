import { describe, expect, it } from "vitest";
import {
  analyzeEventReadinessLocally,
  createAutomationRuleSchema,
  runAiAssistantSchema,
} from "@/modules/ai/schemas";

const ORG_ID = "11111111-1111-4111-8111-111111111111";
const EVENT_ID = "22222222-2222-4222-8222-222222222222";

describe("Phase 9 AI and Automations", () => {
  it("produces deterministic readiness recommendations and requires human approval", () => {
    const res = analyzeEventReadinessLocally({
      eventTitle: "Summit BH",
      openTasks: 5,
      overdueTasks: 2,
      plannedBudgetCents: 100000,
      actualBudgetCents: 120000,
      pendingDeliverables: 1,
    });
    expect(res.requiresHumanApproval).toBe(true);
    expect(res.recommendations.length).toBe(3);
  });

  it("requires explicit consent for AI analysis and validates automation rules", () => {
    expect(
      runAiAssistantSchema.safeParse({
        organizationId: ORG_ID,
        eventId: EVENT_ID,
        actionType: "planning_review",
        consentConfirmed: false,
      }).success,
    ).toBe(false);

    expect(
      createAutomationRuleSchema.safeParse({
        organizationId: ORG_ID,
        name: "Alerta de orçamento 85%",
        triggerType: "budget_threshold",
        thresholdValue: 85,
      }).success,
    ).toBe(true);
  });
});
