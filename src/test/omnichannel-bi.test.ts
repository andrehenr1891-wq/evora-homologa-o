import { describe, expect, it } from "vitest";
import {
  computeElapsedSalesDays,
  computePredictiveForecast,
  omnichannelDispatchSchema,
  omnichannelTemplateSchema,
  renderOmnichannelTemplate,
} from "@/modules/omnichannel/schemas";

describe("Fase 15 — Omnichannel & BI Preditivo", () => {
  it("renderiza variáveis de template Omnichannel e preserva placeholders ausentes", () => {
    const rendered = renderOmnichannelTemplate(
      "Olá {{nome}}, seu ingresso para {{evento}} ({{setor}}) está confirmado.",
      { nome: "Maria", evento: "EVORA Summit" },
    );
    expect(rendered).toBe("Olá Maria, seu ingresso para EVORA Summit ([setor]) está confirmado.");
  });

  it("calcula previsão preditiva e classifica níveis de alerta (healthy, attention, critical)", () => {
    const healthy = computePredictiveForecast({
      soldTickets: 100,
      totalCapacity: 500,
      averageTicketPriceCents: 10000,
      realizedRevenueCents: 1_000_000,
      plannedExpensesCents: 1_500_000,
      daysElapsed: 10,
      forecastHorizonDays: 14,
    });
    expect(healthy.projectedTickets).toBe(240);
    expect(healthy.projectedRevenueCents).toBe(2_400_000);
    expect(healthy.marginAlertLevel).toBe("healthy");

    const critical = computePredictiveForecast({
      soldTickets: 10,
      totalCapacity: 100,
      averageTicketPriceCents: 5000,
      realizedRevenueCents: 50_000,
      plannedExpensesCents: 500_000,
      daysElapsed: 10,
      forecastHorizonDays: 14,
    });
    expect(critical.marginAlertLevel).toBe("critical");
    expect(critical.breakEvenGapCents).toBeLessThan(0);

    const attention = computePredictiveForecast({
      soldTickets: 50,
      totalCapacity: 50,
      averageTicketPriceCents: 10000,
      realizedRevenueCents: 1_050_000,
      plannedExpensesCents: 1_000_000,
      daysElapsed: 10,
      forecastHorizonDays: 14,
    });
    expect(attention.marginAlertLevel).toBe("attention");
  });

  it("valida schemas de template e disparo Omnichannel", () => {
    expect(
      omnichannelTemplateSchema.safeParse({
        organizationId: "11111111-1111-4111-8111-111111111111",
        channel: "whatsapp",
        triggerEvent: "ticket_purchased",
        templateName: "Confirmação WhatsApp",
        bodyTemplate: "Olá {{nome}}, ingresso emitido!",
        active: true,
      }).success,
    ).toBe(true);

    expect(
      omnichannelDispatchSchema.safeParse({
        organizationId: "11111111-1111-4111-8111-111111111111",
        channel: "email",
        recipientContact: "contato@evora.events",
        bodyTemplate: "Lembrete de evento amanhã.",
      }).success,
    ).toBe(true);
  });

  it("calcula dias reais decorridos de venda sem depender de valor fixo", () => {
    const nowMs = Date.parse("2026-12-28T12:00:00Z");
    expect(computeElapsedSalesDays([], nowMs)).toBe(1);
    expect(computeElapsedSalesDays(["2026-12-14T12:00:00Z", "2026-12-20T12:00:00Z"], nowMs)).toBe(
      14,
    );
  });
});
