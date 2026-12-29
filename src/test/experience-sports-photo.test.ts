import { describe, expect, it } from "vitest";
import { groupParticipantAgenda } from "@/modules/portal/experience";
import {
  buildAthleteCertificateSummary,
  parseCsvSportsResults,
  rankCategoryStandings,
} from "@/modules/sports/results";

describe("FASE K — EVORA Experience, Sports & Photo", () => {
  it("importa resultados CSV em lote, ordena classificações e gera certificado", () => {
    const csv = ["bib_number,finish_time_ms", "104,3725000", "101,3600000", "bad,0"].join("\n");
    const parsed = parseCsvSportsResults(csv);
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.errors).toHaveLength(1);

    const ranked = rankCategoryStandings(parsed.rows);
    expect(ranked[0]?.bibNumber).toBe("101");
    expect(ranked[0]?.computedRank).toBe(1);
    expect(ranked[0]?.formattedTime).toBe("01:00:00");

    const cert = buildAthleteCertificateSummary({
      registrationId: "abcdef12-1111-4111-8111-111111111111",
      athleteName: "Lucas Corredor",
      eventTitle: "Maratona EVORA",
      categoryName: "10K Masculino",
      bibNumber: "101",
      finishTimeMs: 3600000,
      overallRank: 1,
    });
    expect(cert.verificationCode).toBe("EVR-ABCDEF12");
    expect(cert.formattedTime).toBe("01:00:00");
  });

  it("organiza agenda do participante entre eventos futuros e passados", () => {
    const nowMs = Date.parse("2026-12-29T12:00:00Z");
    const grouped = groupParticipantAgenda(
      [
        {
          id: "o1",
          events: { title: "Futuro", slug: "futuro", starts_at: "2027-03-01T10:00:00Z" },
          tickets: [{}],
        },
        {
          id: "o2",
          events: { title: "Passado", slug: "passado", starts_at: "2026-10-01T10:00:00Z" },
          tickets: [{}, {}],
        },
      ],
      nowMs,
    );
    expect(grouped.upcoming).toHaveLength(1);
    expect(grouped.past).toHaveLength(1);
    expect(grouped.past[0]?.ticketsCount).toBe(2);
  });
});
