import { createFileRoute, Link } from "@tanstack/react-router";
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { z } from "zod";
import { SiteShell } from "@/components/brand/site-shell";
import { OrgNav } from "@/components/layout/org-nav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { listOrganizations } from "@/lib/organizations.functions";
import { getOrganizationBranding, upsertOrganizationBranding } from "@/lib/whitelabel.functions";
import {
  computeAnonymizedBenchmark,
  computeEventReadinessScore,
  normalizeCustomDomain,
  simulateEventDigitalTwin,
  type BenchmarkSegment,
} from "@/modules/whitelabel/competitive";

const orgsQueryOptions = () =>
  queryOptions({ queryKey: ["organizations"], queryFn: () => listOrganizations(), retry: false });

export const Route = createFileRoute("/_authenticated/whitelabel")({
  validateSearch: z.object({ org: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(orgsQueryOptions()),
  head: () => ({
    meta: [{ title: "White-label & Domínio — EVORA" }, { name: "robots", content: "noindex" }],
  }),
  component: WhitelabelPage,
});

function WhitelabelPage() {
  const { data: organizations } = useSuspenseQuery(orgsQueryOptions());
  const { org } = Route.useSearch();
  const queryClient = useQueryClient();

  const selectedOrg =
    organizations.find((item) => item.id === org) ??
    (organizations.length === 1 ? organizations[0] : undefined);

  const fetchBranding = useServerFn(getOrganizationBranding);
  const saveBrandingFn = useServerFn(upsertOrganizationBranding);

  const brandingQuery = useQuery({
    queryKey: ["org-branding", selectedOrg?.id],
    queryFn: () => fetchBranding({ data: { organizationId: selectedOrg!.id } }),
    enabled: Boolean(selectedOrg?.id),
    retry: false,
  });

  const [brandName, setBrandName] = useState("");
  const [customDomain, setCustomDomain] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#06B6D4");
  const [accentColor, setAccentColor] = useState("#2563EB");
  const [logoUrl, setLogoUrl] = useState("");
  const [whitelabelEnabled, setWhitelabelEnabled] = useState(false);
  const [feedback, setFeedback] = useState("");

  // Digital Twin & Benchmarking interactive state
  const [expectedAttendees, setExpectedAttendees] = useState(1200);
  const [gatesCount, setGatesCount] = useState(4);
  const [throughputPerGate, setThroughputPerGate] = useState(5);
  const [arrivalWindowMinutes, setArrivalWindowMinutes] = useState(60);
  const [benchmarkSegment, setBenchmarkSegment] = useState<BenchmarkSegment>("corporate");
  const [conversionRate, setConversionRate] = useState(18);
  const [attendanceRate, setAttendanceRate] = useState(85);
  const [netMargin, setNetMargin] = useState(31);

  const domainDiag = customDomain.trim() ? normalizeCustomDomain(customDomain) : null;
  const twin = simulateEventDigitalTwin({
    expectedAttendees,
    gatesCount,
    throughputPerGatePerMinute: throughputPerGate,
    arrivalWindowMinutes,
  });
  const readiness = computeEventReadinessScore({
    hasWhitelabelIdentity: Boolean(brandName.trim() || whitelabelEnabled),
    hasVerifiedDomain: Boolean(brandingQuery.data?.domain_verified),
    hasPublishedEvent: true,
    hasTicketLots: true,
    hasPositiveBudgetCoverage: netMargin > 0,
    hasCheckinStaffConfigured: gatesCount >= twin.recommendedGates,
    hasConfirmedPartners: true,
  });
  const benchmark = computeAnonymizedBenchmark({
    segment: benchmarkSegment,
    ticketConversionPercent: conversionRate,
    attendanceRatePercent: attendanceRate,
    netMarginPercent: netMargin,
  });

  useEffect(() => {
    const b = brandingQuery.data;
    if (!b) return;
    setBrandName(b.brand_name ?? "");
    setCustomDomain(b.custom_domain ?? "");
    setPrimaryColor(b.primary_color);
    setAccentColor(b.accent_color);
    setLogoUrl(b.logo_url ?? "");
    setWhitelabelEnabled(b.whitelabel_enabled);
  }, [brandingQuery.data]);

  const saveMutation = useMutation({
    mutationFn: saveBrandingFn,
    onSuccess: async () => {
      setFeedback("Identidade White-label salva com sucesso.");
      await queryClient.invalidateQueries({ queryKey: ["org-branding", selectedOrg?.id] });
    },
    onError: (err) =>
      setFeedback(err instanceof Error ? err.message : "Erro ao salvar configurações White-label."),
  });

  return (
    <SiteShell>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-50">
              White-label &amp; Multi-domínio
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Personalize marca, cores, logotipo e domínio próprio da organização para o portal do
              participante.
            </p>
          </div>
          {organizations.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {organizations.map((item) => (
                <Link
                  key={item.id}
                  to="/whitelabel"
                  search={{ org: item.id }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                    selectedOrg?.id === item.id
                      ? "border-cyan-400 bg-cyan-500/15 text-cyan-200"
                      : "border-slate-800 bg-slate-900 text-slate-300"
                  }`}
                >
                  {item.name}
                </Link>
              ))}
            </div>
          )}

          {selectedOrg && (
            <div className="mt-8 grid gap-6 lg:grid-cols-3">
              <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-300">
                    Event Readiness Score
                  </h2>
                  <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-xs font-bold text-cyan-300">
                    {readiness.score}/100 ({readiness.grade})
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {readiness.readyForLaunch
                    ? "Pronto para lançamento comercial."
                    : "Complete os pilares pendentes antes da abertura."}
                </p>
                <ul className="mt-4 space-y-2 text-xs">
                  {readiness.items.map((item) => (
                    <li
                      key={item.key}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2"
                    >
                      <span className="text-slate-200">{item.label}</span>
                      <span
                        className={
                          item.status === "complete"
                            ? "font-semibold text-emerald-400"
                            : item.status === "warning"
                              ? "font-semibold text-amber-300"
                              : "font-semibold text-rose-400"
                        }
                      >
                        {item.earnedPoints}/{item.weight}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-300">
                    Digital Twin Operacional
                  </h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      twin.bottleneckStatus === "optimal"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : twin.bottleneckStatus === "attention"
                          ? "bg-amber-500/15 text-amber-300"
                          : "bg-rose-500/15 text-rose-300"
                    }`}
                  >
                    {twin.utilizationPercent}% uso
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <Label htmlFor="dt-attendees">Público Esperado</Label>
                    <Input
                      id="dt-attendees"
                      type="number"
                      min={10}
                      value={expectedAttendees}
                      onChange={(e) => setExpectedAttendees(Number(e.target.value) || 0)}
                      className="mt-1 h-8 text-xs"
                    />
                  </div>
                  <div>
                    <Label htmlFor="dt-gates">Portões Ativos</Label>
                    <Input
                      id="dt-gates"
                      type="number"
                      min={1}
                      value={gatesCount}
                      onChange={(e) => setGatesCount(Number(e.target.value) || 1)}
                      className="mt-1 h-8 text-xs"
                    />
                  </div>
                  <div>
                    <Label htmlFor="dt-throughput">Check-ins/min/portão</Label>
                    <Input
                      id="dt-throughput"
                      type="number"
                      min={1}
                      value={throughputPerGate}
                      onChange={(e) => setThroughputPerGate(Number(e.target.value) || 1)}
                      className="mt-1 h-8 text-xs"
                    />
                  </div>
                  <div>
                    <Label htmlFor="dt-window">Janela Chegada (min)</Label>
                    <Input
                      id="dt-window"
                      type="number"
                      min={10}
                      value={arrivalWindowMinutes}
                      onChange={(e) => setArrivalWindowMinutes(Number(e.target.value) || 10)}
                      className="mt-1 h-8 text-xs"
                    />
                  </div>
                </div>
                <div className="mt-4 space-y-1.5 rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-300">
                  <p>
                    Pico estimado: <strong>{twin.arrivalPeakAttendees}</strong> participantes
                  </p>
                  <p>
                    Fila máxima estimada: <strong>{twin.estimatedPeakQueueMinutes} min</strong>
                  </p>
                  <p>
                    Recomendação: <strong>{twin.recommendedGates} portões</strong> ·{" "}
                    <strong>{twin.recommendedStaff} operadores</strong>
                  </p>
                </div>
              </section>

              <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
                <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-300">
                  Benchmarking Anonimizado
                </h2>
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div className="col-span-3">
                    <Label htmlFor="bm-segment">Segmento de Comparação</Label>
                    <select
                      id="bm-segment"
                      value={benchmarkSegment}
                      onChange={(e) => setBenchmarkSegment(e.target.value as BenchmarkSegment)}
                      className="mt-1 h-8 w-full rounded-md border border-slate-700 bg-slate-950 px-2 text-xs text-slate-100"
                    >
                      <option value="corporate">Eventos Corporativos</option>
                      <option value="sports">Esportes &amp; Corridas</option>
                      <option value="festival">Festivais &amp; Shows</option>
                      <option value="congress">Congressos &amp; Seminários</option>
                      <option value="default">Mercado EventTech Geral</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="bm-conv">Conversão (%)</Label>
                    <Input
                      id="bm-conv"
                      type="number"
                      value={conversionRate}
                      onChange={(e) => setConversionRate(Number(e.target.value) || 0)}
                      className="mt-1 h-8 text-xs"
                    />
                  </div>
                  <div>
                    <Label htmlFor="bm-att">Check-in (%)</Label>
                    <Input
                      id="bm-att"
                      type="number"
                      value={attendanceRate}
                      onChange={(e) => setAttendanceRate(Number(e.target.value) || 0)}
                      className="mt-1 h-8 text-xs"
                    />
                  </div>
                  <div>
                    <Label htmlFor="bm-margin">Margem (%)</Label>
                    <Input
                      id="bm-margin"
                      type="number"
                      value={netMargin}
                      onChange={(e) => setNetMargin(Number(e.target.value) || 0)}
                      className="mt-1 h-8 text-xs"
                    />
                  </div>
                </div>
                <ul className="mt-4 space-y-2 text-xs">
                  {benchmark.metrics.map((m) => (
                    <li
                      key={m.key}
                      className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-slate-200">{m.label}</span>
                        <span className="font-semibold text-cyan-300">
                          {m.orgValue}
                          {m.unit}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Mediana: {m.benchmarkMedian}
                        {m.unit} · Top 25%: {m.benchmarkTopQuartile}
                        {m.unit}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}
        </div>

        <OrgNav active="whitelabel" organizationId={selectedOrg?.id} />

        {!selectedOrg ? (
          <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-300">
            Selecione ou crie uma organização em{" "}
            <Link to="/organizacoes" className="text-cyan-400 underline">
              Visão 360° &amp; Org
            </Link>{" "}
            para configurar o White-label.
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-5">
            <form
              className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-6 lg:col-span-3"
              onSubmit={(e) => {
                e.preventDefault();
                setFeedback("");
                saveMutation.mutate({
                  data: {
                    organizationId: selectedOrg.id,
                    brandName: brandName.trim() || null,
                    customDomain: customDomain.trim() || null,
                    primaryColor,
                    accentColor,
                    logoUrl: logoUrl.trim() || null,
                    whitelabelEnabled,
                  },
                });
              }}
            >
              <div>
                <Label htmlFor="wl-brand-name">Nome da Marca Exibida</Label>
                <Input
                  id="wl-brand-name"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder={selectedOrg.name}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="wl-custom-domain">Domínio Próprio (CNAME)</Label>
                <Input
                  id="wl-custom-domain"
                  value={customDomain}
                  onChange={(e) => setCustomDomain(e.target.value)}
                  placeholder="eventos.suaempresa.com.br"
                  className="mt-1"
                />
                <p className="mt-1 text-xs text-slate-400">
                  Aponte um registro DNS CNAME para{" "}
                  <code className="text-cyan-300">
                    {domainDiag?.cnameTarget ?? "cname.evora.events"}
                  </code>
                  . Status:{" "}
                  <span className="font-medium text-slate-200">
                    {brandingQuery.data?.domain_verified ? "Verificado" : "Aguardando apontamento"}
                  </span>
                </p>
                {domainDiag && (
                  <p className="mt-1 text-[11px] text-slate-400">
                    {domainDiag.valid ? (
                      <>
                        Domínio normalizado:{" "}
                        <code className="text-emerald-300">{domainDiag.normalized}</code> · TXT:{" "}
                        <code className="text-slate-300">{domainDiag.txtRecordName}</code>
                      </>
                    ) : (
                      <span className="text-amber-300">{domainDiag.reason}</span>
                    )}
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="wl-primary-color">Cor Primária (Hex)</Label>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      type="color"
                      aria-label="Seletor de cor primária"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="h-9 w-12 cursor-pointer rounded border border-slate-700 bg-slate-950"
                    />
                    <Input
                      id="wl-primary-color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="wl-accent-color">Cor de Destaque (Hex)</Label>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      type="color"
                      aria-label="Seletor de cor de destaque"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="h-9 w-12 cursor-pointer rounded border border-slate-700 bg-slate-950"
                    />
                    <Input
                      id="wl-accent-color"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div>
                <Label htmlFor="wl-logo-url">URL do Logotipo (SVG ou PNG)</Label>
                <Input
                  id="wl-logo-url"
                  type="url"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://cdn.suaempresa.com.br/logo.svg"
                  className="mt-1"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-200">
                <input
                  type="checkbox"
                  checked={whitelabelEnabled}
                  onChange={(e) => setWhitelabelEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-700 bg-slate-950"
                />
                Ativar White-label no portal público e comprovantes da organização
              </label>

              {feedback && (
                <p className="rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-cyan-200">
                  {feedback}
                </p>
              )}

              {selectedOrg && (
                <div className="mt-8 grid gap-6 lg:grid-cols-3">
                  <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-300">
                        Event Readiness Score
                      </h2>
                      <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-xs font-bold text-cyan-300">
                        {readiness.score}/100 ({readiness.grade})
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {readiness.readyForLaunch
                        ? "Pronto para lançamento comercial."
                        : "Complete os pilares pendentes antes da abertura."}
                    </p>
                    <ul className="mt-4 space-y-2 text-xs">
                      {readiness.items.map((item) => (
                        <li
                          key={item.key}
                          className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2"
                        >
                          <span className="text-slate-200">{item.label}</span>
                          <span
                            className={
                              item.status === "complete"
                                ? "font-semibold text-emerald-400"
                                : item.status === "warning"
                                  ? "font-semibold text-amber-300"
                                  : "font-semibold text-rose-400"
                            }
                          >
                            {item.earnedPoints}/{item.weight}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-300">
                        Digital Twin Operacional
                      </h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          twin.bottleneckStatus === "optimal"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : twin.bottleneckStatus === "attention"
                              ? "bg-amber-500/15 text-amber-300"
                              : "bg-rose-500/15 text-rose-300"
                        }`}
                      >
                        {twin.utilizationPercent}% uso
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <Label htmlFor="dt-attendees">Público Esperado</Label>
                        <Input
                          id="dt-attendees"
                          type="number"
                          min={10}
                          value={expectedAttendees}
                          onChange={(e) => setExpectedAttendees(Number(e.target.value) || 0)}
                          className="mt-1 h-8 text-xs"
                        />
                      </div>
                      <div>
                        <Label htmlFor="dt-gates">Portões Ativos</Label>
                        <Input
                          id="dt-gates"
                          type="number"
                          min={1}
                          value={gatesCount}
                          onChange={(e) => setGatesCount(Number(e.target.value) || 1)}
                          className="mt-1 h-8 text-xs"
                        />
                      </div>
                      <div>
                        <Label htmlFor="dt-throughput">Check-ins/min/portão</Label>
                        <Input
                          id="dt-throughput"
                          type="number"
                          min={1}
                          value={throughputPerGate}
                          onChange={(e) => setThroughputPerGate(Number(e.target.value) || 1)}
                          className="mt-1 h-8 text-xs"
                        />
                      </div>
                      <div>
                        <Label htmlFor="dt-window">Janela Chegada (min)</Label>
                        <Input
                          id="dt-window"
                          type="number"
                          min={10}
                          value={arrivalWindowMinutes}
                          onChange={(e) => setArrivalWindowMinutes(Number(e.target.value) || 10)}
                          className="mt-1 h-8 text-xs"
                        />
                      </div>
                    </div>
                    <div className="mt-4 space-y-1.5 rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-300">
                      <p>
                        Pico estimado: <strong>{twin.arrivalPeakAttendees}</strong> participantes
                      </p>
                      <p>
                        Fila máxima estimada: <strong>{twin.estimatedPeakQueueMinutes} min</strong>
                      </p>
                      <p>
                        Recomendação: <strong>{twin.recommendedGates} portões</strong> ·{" "}
                        <strong>{twin.recommendedStaff} operadores</strong>
                      </p>
                    </div>
                  </section>

                  <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
                    <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-300">
                      Benchmarking Anonimizado
                    </h2>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                      <div className="col-span-3">
                        <Label htmlFor="bm-segment">Segmento de Comparação</Label>
                        <select
                          id="bm-segment"
                          value={benchmarkSegment}
                          onChange={(e) => setBenchmarkSegment(e.target.value as BenchmarkSegment)}
                          className="mt-1 h-8 w-full rounded-md border border-slate-700 bg-slate-950 px-2 text-xs text-slate-100"
                        >
                          <option value="corporate">Eventos Corporativos</option>
                          <option value="sports">Esportes &amp; Corridas</option>
                          <option value="festival">Festivais &amp; Shows</option>
                          <option value="congress">Congressos &amp; Seminários</option>
                          <option value="default">Mercado EventTech Geral</option>
                        </select>
                      </div>
                      <div>
                        <Label htmlFor="bm-conv">Conversão (%)</Label>
                        <Input
                          id="bm-conv"
                          type="number"
                          value={conversionRate}
                          onChange={(e) => setConversionRate(Number(e.target.value) || 0)}
                          className="mt-1 h-8 text-xs"
                        />
                      </div>
                      <div>
                        <Label htmlFor="bm-att">Check-in (%)</Label>
                        <Input
                          id="bm-att"
                          type="number"
                          value={attendanceRate}
                          onChange={(e) => setAttendanceRate(Number(e.target.value) || 0)}
                          className="mt-1 h-8 text-xs"
                        />
                      </div>
                      <div>
                        <Label htmlFor="bm-margin">Margem (%)</Label>
                        <Input
                          id="bm-margin"
                          type="number"
                          value={netMargin}
                          onChange={(e) => setNetMargin(Number(e.target.value) || 0)}
                          className="mt-1 h-8 text-xs"
                        />
                      </div>
                    </div>
                    <ul className="mt-4 space-y-2 text-xs">
                      {benchmark.metrics.map((m) => (
                        <li
                          key={m.key}
                          className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-slate-200">{m.label}</span>
                            <span className="font-semibold text-cyan-300">
                              {m.orgValue}
                              {m.unit}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            Mediana: {m.benchmarkMedian}
                            {m.unit} · Top 25%: {m.benchmarkTopQuartile}
                            {m.unit}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>
              )}

              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Salvando..." : "Salvar identidade White-label"}
              </Button>
            </form>

            <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-6 lg:col-span-2">
              <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-400">
                Pré-visualização do Portal
              </h2>
              <div
                className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950"
                style={{ borderTopColor: primaryColor, borderTopWidth: "4px" }}
              >
                <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
                  <div className="flex items-center gap-2">
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt={brandName || selectedOrg.name}
                        className="h-7 w-7 rounded object-contain"
                      />
                    ) : (
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded font-bold text-slate-950"
                        style={{ backgroundColor: primaryColor }}
                      >
                        {(brandName || selectedOrg.name).slice(0, 1).toUpperCase()}
                      </span>
                    )}

                    {selectedOrg && (
                      <div className="mt-8 grid gap-6 lg:grid-cols-3">
                        <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
                          <div className="flex items-center justify-between">
                            <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-300">
                              Event Readiness Score
                            </h2>
                            <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-xs font-bold text-cyan-300">
                              {readiness.score}/100 ({readiness.grade})
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-400">
                            {readiness.readyForLaunch
                              ? "Pronto para lançamento comercial."
                              : "Complete os pilares pendentes antes da abertura."}
                          </p>
                          <ul className="mt-4 space-y-2 text-xs">
                            {readiness.items.map((item) => (
                              <li
                                key={item.key}
                                className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2"
                              >
                                <span className="text-slate-200">{item.label}</span>
                                <span
                                  className={
                                    item.status === "complete"
                                      ? "font-semibold text-emerald-400"
                                      : item.status === "warning"
                                        ? "font-semibold text-amber-300"
                                        : "font-semibold text-rose-400"
                                  }
                                >
                                  {item.earnedPoints}/{item.weight}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </section>

                        <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
                          <div className="flex items-center justify-between">
                            <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-300">
                              Digital Twin Operacional
                            </h2>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                twin.bottleneckStatus === "optimal"
                                  ? "bg-emerald-500/15 text-emerald-300"
                                  : twin.bottleneckStatus === "attention"
                                    ? "bg-amber-500/15 text-amber-300"
                                    : "bg-rose-500/15 text-rose-300"
                              }`}
                            >
                              {twin.utilizationPercent}% uso
                            </span>
                          </div>
                          <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                            <div>
                              <Label htmlFor="dt-attendees">Público Esperado</Label>
                              <Input
                                id="dt-attendees"
                                type="number"
                                min={10}
                                value={expectedAttendees}
                                onChange={(e) => setExpectedAttendees(Number(e.target.value) || 0)}
                                className="mt-1 h-8 text-xs"
                              />
                            </div>
                            <div>
                              <Label htmlFor="dt-gates">Portões Ativos</Label>
                              <Input
                                id="dt-gates"
                                type="number"
                                min={1}
                                value={gatesCount}
                                onChange={(e) => setGatesCount(Number(e.target.value) || 1)}
                                className="mt-1 h-8 text-xs"
                              />
                            </div>
                            <div>
                              <Label htmlFor="dt-throughput">Check-ins/min/portão</Label>
                              <Input
                                id="dt-throughput"
                                type="number"
                                min={1}
                                value={throughputPerGate}
                                onChange={(e) => setThroughputPerGate(Number(e.target.value) || 1)}
                                className="mt-1 h-8 text-xs"
                              />
                            </div>
                            <div>
                              <Label htmlFor="dt-window">Janela Chegada (min)</Label>
                              <Input
                                id="dt-window"
                                type="number"
                                min={10}
                                value={arrivalWindowMinutes}
                                onChange={(e) =>
                                  setArrivalWindowMinutes(Number(e.target.value) || 10)
                                }
                                className="mt-1 h-8 text-xs"
                              />
                            </div>
                          </div>
                          <div className="mt-4 space-y-1.5 rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-300">
                            <p>
                              Pico estimado: <strong>{twin.arrivalPeakAttendees}</strong>{" "}
                              participantes
                            </p>
                            <p>
                              Fila máxima estimada:{" "}
                              <strong>{twin.estimatedPeakQueueMinutes} min</strong>
                            </p>
                            <p>
                              Recomendação: <strong>{twin.recommendedGates} portões</strong> ·{" "}
                              <strong>{twin.recommendedStaff} operadores</strong>
                            </p>
                          </div>
                        </section>

                        <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
                          <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-300">
                            Benchmarking Anonimizado
                          </h2>
                          <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                            <div className="col-span-3">
                              <Label htmlFor="bm-segment">Segmento de Comparação</Label>
                              <select
                                id="bm-segment"
                                value={benchmarkSegment}
                                onChange={(e) =>
                                  setBenchmarkSegment(e.target.value as BenchmarkSegment)
                                }
                                className="mt-1 h-8 w-full rounded-md border border-slate-700 bg-slate-950 px-2 text-xs text-slate-100"
                              >
                                <option value="corporate">Eventos Corporativos</option>
                                <option value="sports">Esportes &amp; Corridas</option>
                                <option value="festival">Festivais &amp; Shows</option>
                                <option value="congress">Congressos &amp; Seminários</option>
                                <option value="default">Mercado EventTech Geral</option>
                              </select>
                            </div>
                            <div>
                              <Label htmlFor="bm-conv">Conversão (%)</Label>
                              <Input
                                id="bm-conv"
                                type="number"
                                value={conversionRate}
                                onChange={(e) => setConversionRate(Number(e.target.value) || 0)}
                                className="mt-1 h-8 text-xs"
                              />
                            </div>
                            <div>
                              <Label htmlFor="bm-att">Check-in (%)</Label>
                              <Input
                                id="bm-att"
                                type="number"
                                value={attendanceRate}
                                onChange={(e) => setAttendanceRate(Number(e.target.value) || 0)}
                                className="mt-1 h-8 text-xs"
                              />
                            </div>
                            <div>
                              <Label htmlFor="bm-margin">Margem (%)</Label>
                              <Input
                                id="bm-margin"
                                type="number"
                                value={netMargin}
                                onChange={(e) => setNetMargin(Number(e.target.value) || 0)}
                                className="mt-1 h-8 text-xs"
                              />
                            </div>
                          </div>
                          <ul className="mt-4 space-y-2 text-xs">
                            {benchmark.metrics.map((m) => (
                              <li
                                key={m.key}
                                className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-slate-200">{m.label}</span>
                                  <span className="font-semibold text-cyan-300">
                                    {m.orgValue}
                                    {m.unit}
                                  </span>
                                </div>
                                <p className="mt-0.5 text-[11px] text-slate-400">
                                  Mediana: {m.benchmarkMedian}
                                  {m.unit} · Top 25%: {m.benchmarkTopQuartile}
                                  {m.unit}
                                </p>
                              </li>
                            ))}
                          </ul>
                        </section>
                      </div>
                    )}
                    <span className="font-display text-sm font-semibold text-slate-100">
                      {brandName || selectedOrg.name}
                    </span>
                  </div>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-slate-950"
                    style={{ backgroundColor: accentColor }}
                  >
                    {whitelabelEnabled ? "White-label Ativo" : "Prévia"}
                  </span>
                </div>
                <div className="space-y-3 p-4">
                  <p className="text-xs text-slate-400">
                    Domínio:{" "}
                    <span className="text-slate-200">
                      {customDomain || "evora.events/e/seu-evento"}
                    </span>
                  </p>
                  <button
                    type="button"
                    className="w-full rounded-lg px-3 py-2 text-xs font-semibold text-slate-950"
                    style={{ backgroundColor: primaryColor }}
                  >
                    Garantir Ingresso
                  </button>
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-400">
                <p className="font-medium text-slate-200">Endpoints de Webhook de Pagamento</p>
                <ul className="mt-2 space-y-1 font-mono text-[11px] text-cyan-300">
                  <li>POST /api/webhooks/asaas</li>
                  <li>POST /api/webhooks/mercadopago</li>
                  <li>POST /api/webhooks/stripe</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {selectedOrg && (
          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-300">
                  Event Readiness Score
                </h2>
                <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-xs font-bold text-cyan-300">
                  {readiness.score}/100 ({readiness.grade})
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                {readiness.readyForLaunch
                  ? "Pronto para lançamento comercial."
                  : "Complete os pilares pendentes antes da abertura."}
              </p>
              <ul className="mt-4 space-y-2 text-xs">
                {readiness.items.map((item) => (
                  <li
                    key={item.key}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2"
                  >
                    <span className="text-slate-200">{item.label}</span>
                    <span
                      className={
                        item.status === "complete"
                          ? "font-semibold text-emerald-400"
                          : item.status === "warning"
                            ? "font-semibold text-amber-300"
                            : "font-semibold text-rose-400"
                      }
                    >
                      {item.earnedPoints}/{item.weight}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-300">
                  Digital Twin Operacional
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    twin.bottleneckStatus === "optimal"
                      ? "bg-emerald-500/15 text-emerald-300"
                      : twin.bottleneckStatus === "attention"
                        ? "bg-amber-500/15 text-amber-300"
                        : "bg-rose-500/15 text-rose-300"
                  }`}
                >
                  {twin.utilizationPercent}% uso
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <Label htmlFor="dt-attendees">Público Esperado</Label>
                  <Input
                    id="dt-attendees"
                    type="number"
                    min={10}
                    value={expectedAttendees}
                    onChange={(e) => setExpectedAttendees(Number(e.target.value) || 0)}
                    className="mt-1 h-8 text-xs"
                  />
                </div>
                <div>
                  <Label htmlFor="dt-gates">Portões Ativos</Label>
                  <Input
                    id="dt-gates"
                    type="number"
                    min={1}
                    value={gatesCount}
                    onChange={(e) => setGatesCount(Number(e.target.value) || 1)}
                    className="mt-1 h-8 text-xs"
                  />
                </div>
                <div>
                  <Label htmlFor="dt-throughput">Check-ins/min/portão</Label>
                  <Input
                    id="dt-throughput"
                    type="number"
                    min={1}
                    value={throughputPerGate}
                    onChange={(e) => setThroughputPerGate(Number(e.target.value) || 1)}
                    className="mt-1 h-8 text-xs"
                  />
                </div>
                <div>
                  <Label htmlFor="dt-window">Janela Chegada (min)</Label>
                  <Input
                    id="dt-window"
                    type="number"
                    min={10}
                    value={arrivalWindowMinutes}
                    onChange={(e) => setArrivalWindowMinutes(Number(e.target.value) || 10)}
                    className="mt-1 h-8 text-xs"
                  />
                </div>
              </div>
              <div className="mt-4 space-y-1.5 rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-300">
                <p>
                  Pico estimado: <strong>{twin.arrivalPeakAttendees}</strong> participantes
                </p>
                <p>
                  Fila máxima estimada: <strong>{twin.estimatedPeakQueueMinutes} min</strong>
                </p>
                <p>
                  Recomendação: <strong>{twin.recommendedGates} portões</strong> ·{" "}
                  <strong>{twin.recommendedStaff} operadores</strong>
                </p>
              </div>
            </section>

            <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
              <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-300">
                Benchmarking Anonimizado
              </h2>
              <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                <div className="col-span-3">
                  <Label htmlFor="bm-segment">Segmento de Comparação</Label>
                  <select
                    id="bm-segment"
                    value={benchmarkSegment}
                    onChange={(e) => setBenchmarkSegment(e.target.value as BenchmarkSegment)}
                    className="mt-1 h-8 w-full rounded-md border border-slate-700 bg-slate-950 px-2 text-xs text-slate-100"
                  >
                    <option value="corporate">Eventos Corporativos</option>
                    <option value="sports">Esportes &amp; Corridas</option>
                    <option value="festival">Festivais &amp; Shows</option>
                    <option value="congress">Congressos &amp; Seminários</option>
                    <option value="default">Mercado EventTech Geral</option>
                  </select>
                </div>
                <div>
                  <Label htmlFor="bm-conv">Conversão (%)</Label>
                  <Input
                    id="bm-conv"
                    type="number"
                    value={conversionRate}
                    onChange={(e) => setConversionRate(Number(e.target.value) || 0)}
                    className="mt-1 h-8 text-xs"
                  />
                </div>
                <div>
                  <Label htmlFor="bm-att">Check-in (%)</Label>
                  <Input
                    id="bm-att"
                    type="number"
                    value={attendanceRate}
                    onChange={(e) => setAttendanceRate(Number(e.target.value) || 0)}
                    className="mt-1 h-8 text-xs"
                  />
                </div>
                <div>
                  <Label htmlFor="bm-margin">Margem (%)</Label>
                  <Input
                    id="bm-margin"
                    type="number"
                    value={netMargin}
                    onChange={(e) => setNetMargin(Number(e.target.value) || 0)}
                    className="mt-1 h-8 text-xs"
                  />
                </div>
              </div>
              <ul className="mt-4 space-y-2 text-xs">
                {benchmark.metrics.map((m) => (
                  <li
                    key={m.key}
                    className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-slate-200">{m.label}</span>
                      <span className="font-semibold text-cyan-300">
                        {m.orgValue}
                        {m.unit}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Mediana: {m.benchmarkMedian}
                      {m.unit} · Top 25%: {m.benchmarkTopQuartile}
                      {m.unit}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </div>
    </SiteShell>
  );
}
