import { describe, expect, it } from "vitest";
import {
  createCrmActivitySchema,
  createCrmProposalSchema,
  createProductionProjectSchema,
  createServiceRequestSchema,
} from "@/modules/production/schemas";

const ORG_ID = "11111111-1111-4111-8111-111111111111";
const LEAD_ID = "22222222-2222-4222-8222-222222222222";

describe("Phase 7 EVORA Production and CRM schemas", () => {
  it("validates service requests and executive production projects", () => {
    expect(
      createServiceRequestSchema.safeParse({
        organizationId: ORG_ID,
        title: "Assessoria de Imprensa Summit",
        brief: "Precisamos de cobertura e releases pré e pós-evento.",
      }).success,
    ).toBe(true);

    expect(
      createProductionProjectSchema.safeParse({
        organizationId: ORG_ID,
        title: "Produção Executiva Feira BH",
        scopeSummary: "Coordenação geral de montagem e operação.",
      }).success,
    ).toBe(true);
  });

  it("validates CRM activities and proposals", () => {
    expect(
      createCrmActivitySchema.safeParse({
        leadId: LEAD_ID,
        activityType: "meeting",
        summary: "Reunião de alinhamento comercial realizada.",
      }).success,
    ).toBe(true);

    expect(
      createCrmProposalSchema.safeParse({
        leadId: LEAD_ID,
        title: "Proposta Produção Completa",
        amountCents: 1850000,
      }).success,
    ).toBe(true);
  });
});
