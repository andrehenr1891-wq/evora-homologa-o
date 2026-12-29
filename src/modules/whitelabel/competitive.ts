export interface DomainDiagnostic {
  valid: boolean;
  normalized: string | null;
  cnameTarget: string;
  txtRecordName: string;
  reason?: string;
}

const HOSTNAME_REGEX = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/**
 * Normalizes a custom domain input and returns DNS CNAME / TXT verification targets.
 */
export function normalizeCustomDomain(rawDomain: string): DomainDiagnostic {
  const cleaned = rawDomain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .split("/")[0]
    ?.split(":")[0]
    ?.replace(/\.+$/, "");

  if (!cleaned) {
    return {
      valid: false,
      normalized: null,
      cnameTarget: "cname.evora.events",
      txtRecordName: "_evora-verify",
      reason: "Informe um domínio ou subdomínio válido.",
    };
  }

  if (!HOSTNAME_REGEX.test(cleaned)) {
    return {
      valid: false,
      normalized: null,
      cnameTarget: "cname.evora.events",
      txtRecordName: `_evora-verify.${cleaned}`,
      reason: "Formato de domínio inválido (ex.: eventos.suaempresa.com.br).",
    };
  }

  return {
    valid: true,
    normalized: cleaned,
    cnameTarget: "cname.evora.events",
    txtRecordName: `_evora-verify.${cleaned}`,
  };
}

/**
 * Builds CSS custom properties for White-label theme injection.
 */
export function buildWhitelabelCssVars(branding: {
  brandName?: string | null;
  primaryColor?: string | null;
  accentColor?: string | null;
}) {
  const hexRegex = /^#[0-9a-fA-F]{6}$/;
  const primary = hexRegex.test(branding.primaryColor ?? "")
    ? (branding.primaryColor as string)
    : "#06B6D4";
  const accent = hexRegex.test(branding.accentColor ?? "")
    ? (branding.accentColor as string)
    : "#2563EB";
  const name = branding.brandName?.trim() || "EVORA";

  return {
    "--evora-brand-primary": primary,
    "--evora-brand-accent": accent,
    "--evora-brand-name": name,
  } as const;
}

export interface ReadinessInput {
  hasWhitelabelIdentity: boolean;
  hasVerifiedDomain: boolean;
  hasPublishedEvent: boolean;
  hasTicketLots: boolean;
  hasPositiveBudgetCoverage: boolean;
  hasCheckinStaffConfigured: boolean;
  hasConfirmedPartners: boolean;
}

export interface ReadinessItem {
  key: string;
  label: string;
  weight: number;
  status: "complete" | "warning" | "missing";
  earnedPoints: number;
}

/**
 * Computes a weighted Event Readiness Score (0-100) across key operational pillars.
 */
export function computeEventReadinessScore(input: ReadinessInput) {
  const checks: Array<{
    key: string;
    label: string;
    weight: number;
    done: boolean;
    partial?: boolean;
  }> = [
    {
      key: "event",
      label: "Evento publicado com local e data",
      weight: 20,
      done: input.hasPublishedEvent,
    },
    {
      key: "tickets",
      label: "Lotes de ingressos e precificação configurados",
      weight: 20,
      done: input.hasTicketLots,
    },
    {
      key: "budget",
      label: "Orçamento inteligente e ponto de equilíbrio",
      weight: 20,
      done: input.hasPositiveBudgetCoverage,
    },
    {
      key: "checkin",
      label: "Equipe e portões de check-in dimensionados",
      weight: 15,
      done: input.hasCheckinStaffConfigured,
    },
    {
      key: "whitelabel",
      label: "Identidade White-label e domínio próprio",
      weight: 15,
      done: input.hasWhitelabelIdentity && input.hasVerifiedDomain,
      partial: input.hasWhitelabelIdentity && !input.hasVerifiedDomain,
    },
    {
      key: "partners",
      label: "Fornecedores ou patrocinadores confirmados",
      weight: 10,
      done: input.hasConfirmedPartners,
    },
  ];

  const items: ReadinessItem[] = checks.map((check) => {
    if (check.done) {
      return {
        key: check.key,
        label: check.label,
        weight: check.weight,
        status: "complete",
        earnedPoints: check.weight,
      };
    }
    if (check.partial) {
      return {
        key: check.key,
        label: check.label,
        weight: check.weight,
        status: "warning",
        earnedPoints: Math.round(check.weight * 0.5),
      };
    }
    return {
      key: check.key,
      label: check.label,
      weight: check.weight,
      status: "missing",
      earnedPoints: 0,
    };
  });

  const score = Math.min(
    100,
    items.reduce((acc, item) => acc + item.earnedPoints, 0),
  );
  const grade: "A" | "B" | "C" | "D" =
    score >= 85 ? "A" : score >= 70 ? "B" : score >= 50 ? "C" : "D";

  return {
    score,
    grade,
    readyForLaunch: score >= 75 && input.hasPublishedEvent && input.hasTicketLots,
    items,
  };
}

export interface DigitalTwinInput {
  expectedAttendees: number;
  gatesCount: number;
  throughputPerGatePerMinute: number;
  arrivalWindowMinutes: number;
  peakSharePercent?: number;
}

/**
 * Simulates physical gate throughput, queue wait time, and staffing needs (Digital Twin).
 */
export function simulateEventDigitalTwin(input: DigitalTwinInput) {
  const attendees = Math.max(0, Math.round(input.expectedAttendees));
  const gates = Math.max(1, Math.round(input.gatesCount));
  const throughput = Math.max(1, input.throughputPerGatePerMinute);
  const windowMinutes = Math.max(10, Math.round(input.arrivalWindowMinutes));
  const peakShare = Math.min(100, Math.max(20, input.peakSharePercent ?? 60)) / 100;

  const arrivalPeakAttendees = Math.round(attendees * peakShare);
  const peakWindowMinutes = Math.max(10, Math.round(windowMinutes * 0.5));
  const totalGateCapacity = Math.round(gates * throughput * peakWindowMinutes);
  const utilizationPercent =
    totalGateCapacity > 0 ? Math.round((arrivalPeakAttendees / totalGateCapacity) * 100) : 100;

  const excessAttendees = Math.max(0, arrivalPeakAttendees - totalGateCapacity);
  const totalRatePerMinute = gates * throughput;
  const estimatedPeakQueueMinutes =
    excessAttendees > 0 ? Math.ceil(excessAttendees / totalRatePerMinute) : 2;

  const recommendedGates = Math.max(
    1,
    Math.ceil(arrivalPeakAttendees / (throughput * peakWindowMinutes)),
  );
  const recommendedStaff = recommendedGates * 2 + Math.ceil(recommendedGates / 2);

  const bottleneckStatus: "optimal" | "attention" | "critical" =
    utilizationPercent <= 85 ? "optimal" : utilizationPercent <= 110 ? "attention" : "critical";

  return {
    arrivalPeakAttendees,
    totalGateCapacity,
    utilizationPercent,
    estimatedPeakQueueMinutes,
    recommendedGates,
    recommendedStaff,
    bottleneckStatus,
  };
}

export type BenchmarkSegment = "corporate" | "sports" | "festival" | "congress" | "default";

const SEGMENT_BASELINES: Record<
  BenchmarkSegment,
  {
    label: string;
    conversionMedian: number;
    conversionTop: number;
    attendanceMedian: number;
    attendanceTop: number;
    marginMedian: number;
    marginTop: number;
  }
> = {
  corporate: {
    label: "Eventos Corporativos",
    conversionMedian: 14,
    conversionTop: 24,
    attendanceMedian: 78,
    attendanceTop: 90,
    marginMedian: 28,
    marginTop: 42,
  },
  sports: {
    label: "Esportes & Corridas",
    conversionMedian: 18,
    conversionTop: 30,
    attendanceMedian: 86,
    attendanceTop: 95,
    marginMedian: 32,
    marginTop: 46,
  },
  festival: {
    label: "Festivais & Shows",
    conversionMedian: 12,
    conversionTop: 22,
    attendanceMedian: 88,
    attendanceTop: 96,
    marginMedian: 24,
    marginTop: 38,
  },
  congress: {
    label: "Congressos & Seminários",
    conversionMedian: 16,
    conversionTop: 26,
    attendanceMedian: 82,
    attendanceTop: 92,
    marginMedian: 30,
    marginTop: 44,
  },
  default: {
    label: "Mercado EventTech Geral",
    conversionMedian: 15,
    conversionTop: 25,
    attendanceMedian: 82,
    attendanceTop: 92,
    marginMedian: 27,
    marginTop: 40,
  },
};

/**
 * Compares organization metrics against anonymized EventTech segment baselines.
 */
export function computeAnonymizedBenchmark(input: {
  segment: BenchmarkSegment;
  ticketConversionPercent: number;
  attendanceRatePercent: number;
  netMarginPercent: number;
}) {
  const baseline = SEGMENT_BASELINES[input.segment] ?? SEGMENT_BASELINES.default;

  const classify = (value: number, median: number, top: number) =>
    value >= top ? "above_top" : value >= median ? "above_median" : "below_median";

  return {
    segmentLabel: baseline.label,
    metrics: [
      {
        key: "conversion",
        label: "Conversão de Checkout",
        orgValue: Number(input.ticketConversionPercent.toFixed(1)),
        benchmarkMedian: baseline.conversionMedian,
        benchmarkTopQuartile: baseline.conversionTop,
        unit: "%",
        status: classify(
          input.ticketConversionPercent,
          baseline.conversionMedian,
          baseline.conversionTop,
        ),
      },
      {
        key: "attendance",
        label: "Taxa de Comparecimento (Check-in)",
        orgValue: Number(input.attendanceRatePercent.toFixed(1)),
        benchmarkMedian: baseline.attendanceMedian,
        benchmarkTopQuartile: baseline.attendanceTop,
        unit: "%",
        status: classify(
          input.attendanceRatePercent,
          baseline.attendanceMedian,
          baseline.attendanceTop,
        ),
      },
      {
        key: "margin",
        label: "Margem Líquida do Evento",
        orgValue: Number(input.netMarginPercent.toFixed(1)),
        benchmarkMedian: baseline.marginMedian,
        benchmarkTopQuartile: baseline.marginTop,
        unit: "%",
        status: classify(input.netMarginPercent, baseline.marginMedian, baseline.marginTop),
      },
    ],
  } as const;
}
