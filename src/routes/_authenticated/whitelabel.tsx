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
                  <code className="text-cyan-300">cname.evora.events</code>. Status:{" "}
                  <span className="font-medium text-slate-200">
                    {brandingQuery.data?.domain_verified ? "Verificado" : "Aguardando apontamento"}
                  </span>
                </p>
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
      </div>
    </SiteShell>
  );
}
