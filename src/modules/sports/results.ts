import { formatRaceTimeMs } from "@/modules/sports/schemas";

export interface ParsedRaceResultRow {
  bibNumber: string;
  finishTimeMs: number;
  overallRank?: number;
  categoryRank?: number;
}

export function parseCsvSportsResults(csvText: string): {
  rows: ParsedRaceResultRow[];
  errors: string[];
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.toLowerCase().startsWith("bib_number"));

  const rows: ParsedRaceResultRow[] = [];
  const errors: string[] = [];

  lines.forEach((line, idx) => {
    const parts = line.split(",").map((p) => p.trim());
    const bib = parts[0] ?? "";
    const timeMs = Number(parts[1]);

    if (!bib || !Number.isFinite(timeMs) || timeMs <= 0) {
      errors.push(`Linha ${idx + 1}: número de peito ou tempo inválido.`);
      return;
    }

    const row: ParsedRaceResultRow = {
      bibNumber: bib,
      finishTimeMs: Math.round(timeMs),
    };
    const overallRank = Number(parts[2]);
    const categoryRank = Number(parts[3]);
    if (Number.isInteger(overallRank) && overallRank > 0) row.overallRank = overallRank;
    if (Number.isInteger(categoryRank) && categoryRank > 0) row.categoryRank = categoryRank;
    rows.push(row);
  });

  return { rows, errors };
}

export function rankCategoryStandings<T extends { finishTimeMs: number }>(
  entries: ReadonlyArray<T>,
): Array<T & { computedRank: number; formattedTime: string }> {
  return [...entries]
    .filter((e) => Number.isFinite(e.finishTimeMs) && e.finishTimeMs > 0)
    .sort((a, b) => a.finishTimeMs - b.finishTimeMs)
    .map((entry, index) => ({
      ...entry,
      computedRank: index + 1,
      formattedTime: formatRaceTimeMs(entry.finishTimeMs),
    }));
}

export function buildAthleteCertificateSummary(params: {
  registrationId: string;
  athleteName: string;
  eventTitle: string;
  categoryName: string;
  bibNumber: string;
  finishTimeMs: number;
  overallRank: number;
}) {
  return {
    athleteName: params.athleteName.trim(),
    eventTitle: params.eventTitle.trim(),
    categoryName: params.categoryName.trim(),
    bibNumber: params.bibNumber.trim(),
    formattedTime: formatRaceTimeMs(params.finishTimeMs),
    overallRank: params.overallRank,
    verificationCode: `EVR-${params.registrationId.slice(0, 8).toUpperCase()}`,
  };
}
