import { describe, expect, it } from "vitest";
import {
  buildWhitelabelCssVars,
  computeAnonymizedBenchmark,
  computeEventReadinessScore,
  normalizeCustomDomain,
  simulateEventDigitalTwin,
} from "../modules/whitelabel/competitive";

describe("EVORA 2.0 Fase L — White-label, Readiness, Digital Twin & Benchmarking", () => {
  it("normaliza domínio próprio e gera tokens CSS White-label", () => {
    const diag = normalizeCustomDomain("HTTPS://Eventos.MinhaProdutora.COM.BR/ingressos");
    expect(diag.valid).toBe(true);
    expect(diag.normalized).toBe("eventos.minhaprodutora.com.br");
    expect(diag.cnameTarget).toBe("cname.evora.events");
    expect(diag.txtRecordName).toBe("_evora-verify.eventos.minhaprodutora.com.br");

    const invalid = normalizeCustomDomain("localhost");
    expect(invalid.valid).toBe(false);

    const vars = buildWhitelabelCssVars({
      brandName: "Produtora Alpha",
      primaryColor: "#10B981",
      accentColor: "invalid",
    });
    expect(vars["--evora-brand-primary"]).toBe("#10B981");
    expect(vars["--evora-brand-accent"]).toBe("#2563EB");
    expect(vars["--evora-brand-name"]).toBe("Produtora Alpha");
  });

  it("calcula Event Readiness Score ponderado", () => {
    const ready = computeEventReadinessScore({
      hasWhitelabelIdentity: true,
      hasVerifiedDomain: true,
      hasPublishedEvent: true,
      hasTicketLots: true,
      hasPositiveBudgetCoverage: true,
      hasCheckinStaffConfigured: true,
      hasConfirmedPartners: false,
    });
    expect(ready.score).toBe(90);
    expect(ready.grade).toBe("A");
    expect(ready.readyForLaunch).toBe(true);

    const partial = computeEventReadinessScore({
      hasWhitelabelIdentity: true,
      hasVerifiedDomain: false,
      hasPublishedEvent: false,
      hasTicketLots: true,
      hasPositiveBudgetCoverage: false,
      hasCheckinStaffConfigured: false,
      hasConfirmedPartners: false,
    });
    expect(partial.score).toBe(28);
    expect(partial.readyForLaunch).toBe(false);
  });

  it("simula Digital Twin de portões e compara Benchmarking anonimizado", () => {
    const congested = simulateEventDigitalTwin({
      expectedAttendees: 2000,
      gatesCount: 2,
      throughputPerGatePerMinute: 4,
      arrivalWindowMinutes: 60,
      peakSharePercent: 60,
    });
    expect(congested.arrivalPeakAttendees).toBe(1200);
    expect(congested.totalGateCapacity).toBe(240);
    expect(congested.bottleneckStatus).toBe("critical");
    expect(congested.recommendedGates).toBe(10);

    const bench = computeAnonymizedBenchmark({
      segment: "sports",
      ticketConversionPercent: 31,
      attendanceRatePercent: 88,
      netMarginPercent: 25,
    });
    expect(bench.segmentLabel).toBe("Esportes & Corridas");
    expect(bench.metrics[0]?.status).toBe("above_top");
    expect(bench.metrics[1]?.status).toBe("above_median");
    expect(bench.metrics[2]?.status).toBe("below_median");
  });
});
