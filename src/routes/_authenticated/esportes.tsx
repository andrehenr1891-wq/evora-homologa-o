import { createFileRoute, Link } from "@tanstack/react-router";
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { SiteShell } from "@/components/brand/site-shell";
import { OrgNav } from "@/components/layout/org-nav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { formatBrlFromCents } from "@/modules/finance/schemas";
import { listOrganizations } from "@/lib/organizations.functions";
import {
  createPhotoGallery,
  createSportsCategory,
  createSportsRegistration,
  getPhotoSignedUrl,
  getSportsPhotoOverview,
  markKitPickedUp,
  registerPhotoAsset,
} from "@/lib/sports.functions";
import {
  TSHIRT_SIZES,
  createPhotoGallerySchema,
  createSportsCategorySchema,
  createSportsRegistrationSchema,
  formatRaceTimeMs,
} from "@/modules/sports/schemas";

const orgsQueryOptions = () =>
  queryOptions({ queryKey: ["organizations"], queryFn: () => listOrganizations(), retry: false });

export const Route = createFileRoute("/_authenticated/esportes")({
  validateSearch: z.object({ org: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(orgsQueryOptions()),
  head: () => ({
    meta: [{ title: "Esportes & Fotografia — EVORA" }, { name: "robots", content: "noindex" }],
  }),
  component: SportsPhotoPage,
});

function SportsPhotoPage() {
  const { data: organizations } = useSuspenseQuery(orgsQueryOptions());
  const { org } = Route.useSearch();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState("");
  const [uploading, setUploading] = useState(false);

  const selectedOrg =
    organizations.find((item) => item.id === org) ??
    (organizations.length === 1 ? organizations[0] : undefined);

  const fetchOverview = useServerFn(getSportsPhotoOverview);
  const createCatFn = useServerFn(createSportsCategory);
  const createRegFn = useServerFn(createSportsRegistration);
  const kitFn = useServerFn(markKitPickedUp);
  const galleryFn = useServerFn(createPhotoGallery);
  const registerAssetFn = useServerFn(registerPhotoAsset);
  const signedUrlFn = useServerFn(getPhotoSignedUrl);

  const overviewQuery = useQuery({
    queryKey: ["sports-photo-overview", selectedOrg?.id],
    queryFn: () => fetchOverview({ data: { organizationId: selectedOrg!.id } }),
    enabled: Boolean(selectedOrg?.id),
    retry: false,
  });

  const invalidateAll = () =>
    queryClient.invalidateQueries({ queryKey: ["sports-photo-overview", selectedOrg?.id] });

  const catMutation = useMutation({
    mutationFn: createCatFn,
    onSuccess: async () => {
      setFeedback("Categoria esportiva criada.");
      await invalidateAll();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao criar categoria."),
  });

  const regMutation = useMutation({
    mutationFn: createRegFn,
    onSuccess: async () => {
      setFeedback("Atleta inscrito.");
      await invalidateAll();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao inscrever atleta."),
  });

  const kitMutation = useMutation({
    mutationFn: kitFn,
    onSuccess: async () => {
      setFeedback("Retirada de kit registrada.");
      await invalidateAll();
    },
  });

  const galleryMutation = useMutation({
    mutationFn: galleryFn,
    onSuccess: async () => {
      setFeedback("Galeria criada.");
      await invalidateAll();
    },
  });

  const overview = overviewQuery.data;

  function handleCreateCategory(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const rawDist = String(fd.get("distanceKm") ?? "").trim();
    const candidate: Record<string, unknown> = {
      organizationId: selectedOrg.id,
      eventId: String(fd.get("eventId") ?? ""),
      name: String(fd.get("name") ?? "").trim(),
      modality: String(fd.get("modality") ?? "").trim(),
    };
    if (rawDist) candidate["distanceKm"] = Number(rawDist);

    const parsed = createSportsCategorySchema.safeParse(candidate);
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Categoria inválida.");
      return;
    }
    catMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  function handleCreateRegistration(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg || !overview) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const categoryId = String(fd.get("categoryId") ?? "");
    const cat = overview.categories.find((c) => c.id === categoryId);
    if (!cat) return;

    const rawTeam = String(fd.get("teamName") ?? "").trim();
    const rawBib = String(fd.get("bibNumber") ?? "").trim();
    const rawSize = String(fd.get("tshirtSize") ?? "").trim();
    const candidate: Record<string, unknown> = {
      organizationId: selectedOrg.id,
      eventId: cat.event_id,
      categoryId,
      athleteName: String(fd.get("athleteName") ?? "").trim(),
    };
    if (rawTeam) candidate["teamName"] = rawTeam;
    if (rawBib) candidate["bibNumber"] = Number(rawBib);
    if (rawSize) candidate["tshirtSize"] = rawSize;

    const parsed = createSportsRegistrationSchema.safeParse(candidate);
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Inscrição inválida.");
      return;
    }
    regMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  function handleCreateGallery(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const parsed = createPhotoGallerySchema.safeParse({
      organizationId: selectedOrg.id,
      eventId: String(fd.get("eventId") ?? ""),
      title: String(fd.get("title") ?? "").trim(),
      published: true,
    });
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Galeria inválida.");
      return;
    }
    galleryMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  async function handleUploadPhoto(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const file = fd.get("file");
    const galleryId = String(fd.get("galleryId") ?? "");
    const title = String(fd.get("title") ?? "").trim();
    const bibTag = String(fd.get("bibTag") ?? "").trim();
    const priceBrl = Number(fd.get("priceBrl") ?? 0);
    if (!(file instanceof File) || file.size === 0 || !galleryId) {
      setFeedback("Selecione uma galeria e uma imagem válida.");
      return;
    }
    setUploading(true);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const storagePath = `${selectedOrg.id}/${galleryId}/${crypto.randomUUID()}-${safeName}`;
      const { error } = await supabase.storage
        .from("event-photos")
        .upload(storagePath, file, { contentType: file.type, upsert: false });
      if (error) throw new Error("Falha no upload da foto.");

      await registerAssetFn({
        data: {
          organizationId: selectedOrg.id,
          galleryId,
          title,
          storagePath,
          priceCents: Math.round(priceBrl * 100),
          ...(bibTag ? { bibTag } : {}),
        },
      });
      form.reset();
      setFeedback("Foto registrada na galeria.");
      await invalidateAll();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Erro ao enviar foto.");
    } finally {
      setUploading(false);
    }
  }

  function exportBibsCsv() {
    if (!overview) return;
    const header = "numero_peito,atleta,equipe,camiseta,categoria,kit_retirado";
    const rows = overview.registrations.map((r) =>
      [
        r.bib_number ?? "",
        `"${r.athlete_name.replace(/"/g, '""')}"`,
        `"${(r.team_name ?? "").replace(/"/g, '""')}"`,
        r.tshirt_size ?? "",
        `"${(r.sports_categories?.name ?? "").replace(/"/g, '""')}"`,
        r.kit_picked_up_at ? "sim" : "nao",
      ].join(","),
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `evora-numeros-peito-${selectedOrg?.id ?? "org"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <SiteShell>
      <section className="section-wrap space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="eyebrow">EVORA ESPORTES · PROVAS, KITS & FOTOGRAFIA</div>
            <h1 className="mt-3 font-display text-3xl font-semibold">
              {selectedOrg ? `Esportes e Fotos · ${selectedOrg.name}` : "Esportes & Fotografia"}
            </h1>
          </div>
          {overview && overview.registrations.length > 0 && (
            <Button type="button" variant="outline" size="sm" onClick={exportBibsCsv}>
              Exportar números de peito (CSV)
            </Button>
          )}
        </div>

        <OrgNav
          organizationId={selectedOrg?.id}
          organizationName={selectedOrg?.name}
          active="esportes"
        />

        <aside className="notice">
          Marcação de fotos utiliza número de peito manual (sem reconhecimento facial biométrico, em
          conformidade com a LGPD). Integração com cronometragem externa por chip aguarda
          credenciais do provedor de cronometragem.
        </aside>

        {feedback && (
          <p role="status" className="text-sm font-medium">
            {feedback}
          </p>
        )}

        {!selectedOrg ? (
          <p className="text-muted-foreground">
            Selecione uma organização em{" "}
            <Link to="/organizacoes" className="underline">
              Organizações
            </Link>
            .
          </p>
        ) : overviewQuery.isLoading ? (
          <p className="text-sm text-muted-foreground">Carregando…</p>
        ) : (
          overview && (
            <div className="grid gap-8 lg:grid-cols-2">
              <section className="space-y-4 rounded-lg border border-border bg-card p-5">
                <h2 className="font-display text-xl font-semibold">
                  Modalidades, Atletas, Kits e Peito
                </h2>
                {overview.canManage && overview.events.length > 0 && (
                  <form onSubmit={handleCreateCategory} className="space-y-2">
                    <select
                      name="eventId"
                      required
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    >
                      <option value="">Evento *</option>
                      {overview.events.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.title}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-3 gap-2">
                      <Input name="name" placeholder="Categoria (10K Masc) *" required />
                      <Input name="modality" placeholder="Modalidade *" required />
                      <Input name="distanceKm" type="number" step="0.1" placeholder="Km" />
                    </div>
                    <Button type="submit" size="sm" variant="outline">
                      Criar categoria
                    </Button>
                  </form>
                )}

                {overview.canManage && overview.categories.length > 0 && (
                  <form
                    onSubmit={handleCreateRegistration}
                    className="space-y-2 border-t border-border pt-4"
                  >
                    <h3 className="text-sm font-medium">Inscrever atleta / equipe</h3>
                    <select
                      name="categoryId"
                      required
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    >
                      <option value="">Categoria *</option>
                      {overview.categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.events?.title ?? "Evento"} — {c.name}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <Input name="athleteName" placeholder="Nome do atleta *" required />
                      <Input name="teamName" placeholder="Equipe (opcional)" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Input name="bibNumber" type="number" min="1" placeholder="Nº Peito" />
                      <select
                        name="tshirtSize"
                        className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                      >
                        <option value="">Camiseta</option>
                        {TSHIRT_SIZES.map((sz) => (
                          <option key={sz} value={sz}>
                            {sz}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Button type="submit" size="sm">
                      Registrar atleta
                    </Button>
                  </form>
                )}

                <ul className="space-y-2 border-t border-border pt-4 text-sm">
                  {overview.registrations.map((reg) => (
                    <li
                      key={reg.id}
                      className="flex items-center justify-between gap-2 rounded border border-border p-2"
                    >
                      <div>
                        <div className="font-medium">
                          #{reg.bib_number ?? "-"} · {reg.athlete_name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {reg.sports_categories?.name ?? ""} · Camiseta: {reg.tshirt_size ?? "-"} ·{" "}
                          Tempo: {formatRaceTimeMs(reg.finish_time_ms)}
                        </div>
                      </div>
                      {!reg.kit_picked_up_at ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => kitMutation.mutate({ data: { registrationId: reg.id } })}
                        >
                          Entregar kit
                        </Button>
                      ) : (
                        <span className="text-xs font-mono text-emerald-400">Kit entregue</span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="space-y-4 rounded-lg border border-border bg-card p-5">
                <h2 className="font-display text-xl font-semibold">Galerias e Fotografia</h2>
                {overview.canManage && overview.events.length > 0 && (
                  <form onSubmit={handleCreateGallery} className="flex gap-2">
                    <select
                      name="eventId"
                      required
                      className="h-10 rounded-md border border-input bg-background px-2 text-sm"
                    >
                      <option value="">Evento *</option>
                      {overview.events.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.title}
                        </option>
                      ))}
                    </select>
                    <Input
                      name="title"
                      placeholder="Título da galeria *"
                      className="flex-1"
                      required
                    />
                    <Button type="submit" variant="outline">
                      Criar galeria
                    </Button>
                  </form>
                )}

                {overview.canManage && overview.galleries.length > 0 && (
                  <form
                    onSubmit={handleUploadPhoto}
                    className="space-y-2 border-t border-border pt-4"
                  >
                    <h3 className="text-sm font-medium">Upload de fotografia (Storage privado)</h3>
                    <select
                      name="galleryId"
                      required
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    >
                      <option value="">Galeria *</option>
                      {overview.galleries.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.title}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-3 gap-2">
                      <Input name="title" placeholder="Título *" required />
                      <Input name="bibTag" placeholder="Nº Peito (tag)" />
                      <Input
                        name="priceBrl"
                        type="number"
                        step="0.01"
                        min="0"
                        defaultValue="0"
                        placeholder="R$"
                      />
                    </div>
                    <Input name="file" type="file" accept="image/*" required />
                    <Button type="submit" size="sm" disabled={uploading}>
                      {uploading ? "Enviando…" : "Enviar foto"}
                    </Button>
                  </form>
                )}

                <ul className="space-y-2 border-t border-border pt-4 text-sm">
                  {overview.assets.map((asset) => (
                    <li
                      key={asset.id}
                      className="flex items-center justify-between gap-2 rounded border border-border p-2"
                    >
                      <div>
                        <div className="font-medium">{asset.title}</div>
                        <div className="text-xs text-muted-foreground">
                          {asset.photo_galleries?.title ?? "Galeria"}
                          {asset.bib_tag ? ` · Peito #${asset.bib_tag}` : ""} ·{" "}
                          {asset.price_cents === 0
                            ? "Gratuita"
                            : formatBrlFromCents(asset.price_cents)}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          const res = await signedUrlFn({ data: { assetId: asset.id } });
                          window.open(res.url, "_blank", "noopener,noreferrer");
                        }}
                      >
                        Abrir
                      </Button>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )
        )}
      </section>
    </SiteShell>
  );
}
