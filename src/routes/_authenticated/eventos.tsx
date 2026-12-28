import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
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
import { Label } from "@/components/ui/label";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { supabase } from "@/integrations/supabase/client";
import {
  addEventLocation,
  addEventSchedule,
  createEvent,
  createEventTask,
  getEventDetails,
  getEventDocumentSignedUrl,
  getOrganizationDashboard,
  listEventCategories,
  listOrganizationEvents,
  registerEventDocument,
  updateEventHighlight,
  updateEventStatus,
  updateEventTaskStatus,
} from "@/lib/events.functions";
import { listOrganizations } from "@/lib/organizations.functions";
import { validateUploadFile } from "@/lib/upload-validation";
import {
  DOCUMENT_CATEGORIES,
  EVENT_STATUSES,
  EVENT_STATUS_LABELS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  createEventLocationSchema,
  createEventScheduleSchema,
  createEventSchema,
  createEventTaskSchema,
  slugifyEventTitle,
} from "@/modules/events/schemas";

const orgsQueryOptions = () =>
  queryOptions({ queryKey: ["organizations"], queryFn: () => listOrganizations(), retry: false });

const categoriesQueryOptions = () =>
  queryOptions({
    queryKey: ["event-categories"],
    queryFn: () => listEventCategories(),
    retry: false,
  });

export const Route = createFileRoute("/_authenticated/eventos")({
  validateSearch: z.object({
    org: z.string().optional(),
    event: z.string().optional(),
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(orgsQueryOptions()),
      context.queryClient.ensureQueryData(categoriesQueryOptions()),
    ]);
  },
  head: () => ({
    meta: [{ title: "Eventos — EVORA" }, { name: "robots", content: "noindex" }],
  }),
  component: EventsWorkspacePage,
});

function EventsWorkspacePage() {
  const { data: organizations } = useSuspenseQuery(orgsQueryOptions());
  const { data: categories } = useSuspenseQuery(categoriesQueryOptions());
  const { org, event: eventParam } = Route.useSearch();
  const navigate = useNavigate({ from: "/eventos" });
  const queryClient = useQueryClient();

  const [feedback, setFeedback] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [createDescriptionHtml, setCreateDescriptionHtml] = useState("");
  const [createBannerUrl, setCreateBannerUrl] = useState("");
  const [createVisibility, setCreateVisibility] = useState<"public" | "unlisted" | "private">(
    "public",
  );
  const [createPublishNow, setCreatePublishNow] = useState(true);
  const [createFeatured, setCreateFeatured] = useState(true);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [docCategory, setDocCategory] = useState<(typeof DOCUMENT_CATEGORIES)[number]>("other");
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const selectedOrg =
    organizations.find((item) => item.id === org) ??
    (organizations.length === 1 ? organizations[0] : undefined);

  const fetchDashboard = useServerFn(getOrganizationDashboard);
  const fetchEvents = useServerFn(listOrganizationEvents);
  const fetchEventDetails = useServerFn(getEventDetails);
  const createEventFn = useServerFn(createEvent);
  const updateStatusFn = useServerFn(updateEventStatus);
  const updateHighlightFn = useServerFn(updateEventHighlight);
  const addLocationFn = useServerFn(addEventLocation);
  const addScheduleFn = useServerFn(addEventSchedule);
  const createTaskFn = useServerFn(createEventTask);
  const updateTaskStatusFn = useServerFn(updateEventTaskStatus);
  const registerDocFn = useServerFn(registerEventDocument);
  const getDocSignedUrlFn = useServerFn(getEventDocumentSignedUrl);

  const dashboardQuery = useQuery({
    queryKey: ["org-dashboard", selectedOrg?.id],
    queryFn: () => fetchDashboard({ data: { organizationId: selectedOrg!.id } }),
    enabled: Boolean(selectedOrg?.id),
    retry: false,
  });

  const eventsQuery = useQuery({
    queryKey: ["org-events", selectedOrg?.id],
    queryFn: () => fetchEvents({ data: { organizationId: selectedOrg!.id } }),
    enabled: Boolean(selectedOrg?.id),
    retry: false,
  });

  const selectedEventId =
    eventParam && eventsQuery.data?.some((e) => e.id === eventParam)
      ? eventParam
      : eventsQuery.data?.[0]?.id;

  const detailsQuery = useQuery({
    queryKey: ["event-details", selectedOrg?.id, selectedEventId],
    queryFn: () =>
      fetchEventDetails({
        data: { organizationId: selectedOrg!.id, eventId: selectedEventId! },
      }),
    enabled: Boolean(selectedOrg?.id && selectedEventId),
    retry: false,
  });

  const invalidateEvents = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["org-dashboard", selectedOrg?.id] }),
      queryClient.invalidateQueries({ queryKey: ["org-events", selectedOrg?.id] }),
      queryClient.invalidateQueries({ queryKey: ["public-events-directory"] }),
      queryClient.invalidateQueries({ queryKey: ["home-featured-events"] }),
      queryClient.invalidateQueries({
        queryKey: ["event-details", selectedOrg?.id, selectedEventId],
      }),
    ]);
  };

  async function uploadEventMediaFile(file: File): Promise<string | null> {
    if (!selectedOrg) return null;
    const check = validateUploadFile({
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      kind: "image",
    });
    if (!check.ok) {
      setFeedback(check.reason);
      return null;
    }
    const objectPath = `${selectedOrg.id}/${Date.now()}-${check.sanitizedName}`;
    const { error } = await supabase.storage.from("event-media").upload(objectPath, file, {
      upsert: false,
    });
    if (error) {
      setFeedback(`Erro ao enviar imagem: ${error.message}`);
      return null;
    }
    const { data } = supabase.storage.from("event-media").getPublicUrl(objectPath);
    return data.publicUrl;
  }

  const createMutation = useMutation({
    mutationFn: createEventFn,
    onSuccess: async (res) => {
      setFeedback("Evento criado com sucesso.");
      await invalidateEvents();
      await navigate({ search: { org: selectedOrg?.id, event: res.id } });
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao criar evento."),
  });

  const statusMutation = useMutation({
    mutationFn: updateStatusFn,
    onSuccess: async () => {
      setFeedback("Situação do evento atualizada.");
      await invalidateEvents();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao atualizar status."),
  });

  const highlightMutation = useMutation({
    mutationFn: updateHighlightFn,
    onSuccess: async () => {
      setFeedback("Banner e destaque na Home atualizados.");
      await invalidateEvents();
    },
    onError: (err) =>
      setFeedback(err instanceof Error ? err.message : "Erro ao atualizar destaque."),
  });

  const locationMutation = useMutation({
    mutationFn: addLocationFn,
    onSuccess: async () => {
      setFeedback("Local adicionado ao evento.");
      await invalidateEvents();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao adicionar local."),
  });

  const scheduleMutation = useMutation({
    mutationFn: addScheduleFn,
    onSuccess: async () => {
      setFeedback("Item de programação adicionado.");
      await invalidateEvents();
    },
    onError: (err) =>
      setFeedback(err instanceof Error ? err.message : "Erro ao adicionar programação."),
  });

  const taskMutation = useMutation({
    mutationFn: createTaskFn,
    onSuccess: async () => {
      setFeedback("Tarefa operacional criada.");
      await invalidateEvents();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao criar tarefa."),
  });

  const taskStatusMutation = useMutation({
    mutationFn: updateTaskStatusFn,
    onSuccess: async () => {
      await invalidateEvents();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Erro ao atualizar tarefa."),
  });

  function handleCreateEvent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const title = String(fd.get("title") ?? "").trim();
    const rawSlug = String(fd.get("slug") ?? "").trim() || slugifyEventTitle(title);
    const rawDesc = createDescriptionHtml.trim();
    const rawStart = String(fd.get("startsAt") ?? "").trim();
    const rawEnd = String(fd.get("endsAt") ?? "").trim();
    const rawCapacity = String(fd.get("capacity") ?? "").trim();
    const rawTagline = String(fd.get("featuredTagline") ?? "").trim();

    const candidate: Record<string, unknown> = {
      organizationId: selectedOrg.id,
      title,
      slug: rawSlug,
      visibility: createVisibility,
      publishNow: createPublishNow,
      featured: createFeatured,
    };
    if (selectedCategoryId) candidate["categoryId"] = selectedCategoryId;
    if (rawDesc) candidate["description"] = rawDesc;
    if (rawStart) candidate["startsAt"] = new Date(rawStart).toISOString();
    if (rawEnd) candidate["endsAt"] = new Date(rawEnd).toISOString();
    if (rawCapacity) candidate["capacity"] = Number(rawCapacity);
    if (createBannerUrl.trim()) candidate["bannerUrl"] = createBannerUrl.trim();
    if (rawTagline) candidate["featuredTagline"] = rawTagline;

    const parsed = createEventSchema.safeParse(candidate);
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Dados do evento inválidos.");
      return;
    }
    createMutation.mutate(
      { data: parsed.data },
      {
        onSuccess: () => {
          form.reset();
          setCreateDescriptionHtml("");
          setCreateBannerUrl("");
        },
      },
    );
  }

  function handleAddLocation(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg || !selectedEventId) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const rawCity = String(fd.get("city") ?? "").trim();
    const rawAddress = String(fd.get("addressLine") ?? "").trim();
    const candidate: Record<string, unknown> = {
      organizationId: selectedOrg.id,
      eventId: selectedEventId,
      name: String(fd.get("name") ?? "").trim(),
      isOnline: fd.get("isOnline") === "on",
    };
    if (rawCity) candidate["city"] = rawCity;
    if (rawAddress) candidate["addressLine"] = rawAddress;

    const parsed = createEventLocationSchema.safeParse(candidate);
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Local inválido.");
      return;
    }
    locationMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  function handleAddSchedule(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg || !selectedEventId) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const rawStart = String(fd.get("startsAt") ?? "").trim();
    const rawSpeaker = String(fd.get("speakerOrOwner") ?? "").trim();
    const candidate: Record<string, unknown> = {
      organizationId: selectedOrg.id,
      eventId: selectedEventId,
      title: String(fd.get("title") ?? "").trim(),
      startsAt: rawStart ? new Date(rawStart).toISOString() : "",
    };
    if (rawSpeaker) candidate["speakerOrOwner"] = rawSpeaker;

    const parsed = createEventScheduleSchema.safeParse(candidate);
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Programação inválida.");
      return;
    }
    scheduleMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  function handleAddTask(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg || !selectedEventId) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const rawDue = String(fd.get("dueAt") ?? "").trim();
    const candidate: Record<string, unknown> = {
      organizationId: selectedOrg.id,
      eventId: selectedEventId,
      title: String(fd.get("title") ?? "").trim(),
      priority: String(fd.get("priority") ?? "medium"),
    };
    if (rawDue) candidate["dueAt"] = new Date(rawDue).toISOString();

    const parsed = createEventTaskSchema.safeParse(candidate);
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? "Tarefa inválida.");
      return;
    }
    taskMutation.mutate({ data: parsed.data }, { onSuccess: () => form.reset() });
  }

  async function handleDocumentUpload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedOrg || !selectedEventId) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const file = fd.get("file");
    const title = String(fd.get("title") ?? "").trim();
    if (!(file instanceof File) || file.size === 0) {
      setFeedback("Selecione um arquivo válido para enviar.");
      return;
    }
    if (title.length < 2) {
      setFeedback("Informe o título do documento.");
      return;
    }

    setUploadingDoc(true);
    setFeedback("");
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const storagePath = `${selectedOrg.id}/${selectedEventId}/${crypto.randomUUID()}-${safeName}`;
      const { error: uploadError } = await supabase.storage
        .from("event-documents")
        .upload(storagePath, file, { contentType: file.type, upsert: false });
      if (uploadError) {
        throw new Error("Falha ao enviar arquivo ao Storage privado.");
      }

      await registerDocFn({
        data: {
          organizationId: selectedOrg.id,
          eventId: selectedEventId,
          title,
          category: docCategory,
          storagePath,
          mimeType: file.type || "application/octet-stream",
          sizeBytes: file.size,
        },
      });
      form.reset();
      setFeedback("Documento enviado e registrado com segurança.");
      await invalidateEvents();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Erro ao enviar documento.");
    } finally {
      setUploadingDoc(false);
    }
  }

  return (
    <SiteShell>
      <section className="section-wrap space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="eyebrow">EVORA PLATFORM · CORE DE EVENTOS</div>
            <h1 className="mt-3 font-display text-3xl font-semibold">
              {selectedOrg ? `Eventos · ${selectedOrg.name}` : "Core de Eventos"}
            </h1>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/organizacoes" search={selectedOrg ? { org: selectedOrg.id } : {}}>
              Trocar organização
            </Link>
          </Button>
        </div>

        <OrgNav
          organizationId={selectedOrg?.id}
          organizationName={selectedOrg?.name}
          active="eventos"
        />

        {!selectedOrg ? (
          <p className="text-muted-foreground">
            Selecione ou crie uma organização em{" "}
            <Link to="/organizacoes" className="underline">
              Organizações
            </Link>{" "}
            para gerenciar eventos.
          </p>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-lg border border-border bg-card p-4">
                <div className="text-xs text-muted-foreground">Eventos totais</div>
                <div className="mt-1 font-mono text-2xl font-semibold">
                  {dashboardQuery.data?.totalEvents ?? 0}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <div className="text-xs text-muted-foreground">Eventos ativos</div>
                <div className="mt-1 font-mono text-2xl font-semibold">
                  {dashboardQuery.data?.activeEvents ?? 0}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <div className="text-xs text-muted-foreground">Próximos eventos</div>
                <div className="mt-1 font-mono text-2xl font-semibold">
                  {dashboardQuery.data?.upcomingEvents ?? 0}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <div className="text-xs text-muted-foreground">Tarefas abertas</div>
                <div className="mt-1 font-mono text-2xl font-semibold">
                  {dashboardQuery.data?.openTasks ?? 0}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <div className="text-xs text-muted-foreground">Membros ativos</div>
                <div className="mt-1 font-mono text-2xl font-semibold">
                  {dashboardQuery.data?.activeMembers ?? 0}
                </div>
              </div>
            </div>

            {feedback && (
              <p role="status" className="text-sm font-medium">
                {feedback}
              </p>
            )}

            <div className="grid gap-8 lg:grid-cols-3">
              <section className="space-y-4">
                <h2 className="font-display text-xl font-semibold">Eventos da organização</h2>
                {eventsQuery.isLoading ? (
                  <p className="text-sm text-muted-foreground">Carregando eventos…</p>
                ) : (eventsQuery.data?.length ?? 0) === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhum evento criado ainda.</p>
                ) : (
                  <ul className="space-y-2">
                    {eventsQuery.data?.map((ev) => (
                      <li key={ev.id}>
                        <Button
                          variant={selectedEventId === ev.id ? "default" : "outline"}
                          className="w-full justify-between text-left"
                          onClick={() =>
                            navigate({ search: { org: selectedOrg.id, event: ev.id } })
                          }
                        >
                          <span className="truncate">{ev.title}</span>
                          <span className="ml-2 font-mono text-xs opacity-80">{ev.status}</span>
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}

                <form
                  onSubmit={handleCreateEvent}
                  className="space-y-3 rounded-lg border border-border bg-card p-4"
                >
                  <h3 className="font-medium">Novo evento</h3>
                  <div>
                    <Label htmlFor="ev-title">Título *</Label>
                    <Input id="ev-title" name="title" minLength={2} maxLength={160} required />
                  </div>
                  <div>
                    <Label htmlFor="ev-slug">Slug (opcional)</Label>
                    <Input id="ev-slug" name="slug" placeholder="ex: summit-bh-2027" />
                  </div>
                  <div>
                    <Label htmlFor="ev-cat">Segmento</Label>
                    <select
                      id="ev-cat"
                      value={selectedCategoryId}
                      onChange={(e) => setSelectedCategoryId(e.target.value)}
                      className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      <option value="">Selecione…</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label htmlFor="ev-start">Início</Label>
                      <Input id="ev-start" name="startsAt" type="datetime-local" />
                    </div>
                    <div>
                      <Label htmlFor="ev-end">Término</Label>
                      <Input id="ev-end" name="endsAt" type="datetime-local" />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="ev-cap">Capacidade</Label>
                    <Input id="ev-cap" name="capacity" type="number" min={1} />
                  </div>
                  <div>
                    <Label htmlFor="ev-banner-file">Imagem de Capa / Banner</Label>
                    <div className="mt-1 space-y-2">
                      <Input
                        id="ev-banner-file"
                        type="file"
                        accept="image/*"
                        disabled={uploadingBanner}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setUploadingBanner(true);
                          const url = await uploadEventMediaFile(file);
                          if (url) setCreateBannerUrl(url);
                          setUploadingBanner(false);
                        }}
                      />
                      <Input
                        value={createBannerUrl}
                        onChange={(e) => setCreateBannerUrl(e.target.value)}
                        placeholder="Ou cole a URL da imagem (https://...)"
                        type="url"
                      />
                      {createBannerUrl && (
                        <img
                          src={createBannerUrl}
                          alt="Prévia do banner"
                          className="h-24 w-full rounded-md border border-border object-cover"
                        />
                      )}
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="ev-tagline-new">Chamada do Destaque (opcional)</Label>
                    <Input
                      id="ev-tagline-new"
                      name="featuredTagline"
                      placeholder="Ex: 1º lote com desconto especial!"
                    />
                  </div>
                  <div>
                    <Label htmlFor="ev-visibility">Visibilidade</Label>
                    <select
                      id="ev-visibility"
                      value={createVisibility}
                      onChange={(e) =>
                        setCreateVisibility(e.target.value as "public" | "unlisted" | "private")
                      }
                      className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      <option value="public">Público (exibir em EVORATICKETS e /e)</option>
                      <option value="unlisted">Não listado (somente link direto)</option>
                      <option value="private">Privado (somente organização)</option>
                    </select>
                  </div>
                  <div className="space-y-2 text-xs">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={createPublishNow}
                        onChange={(e) => setCreatePublishNow(e.target.checked)}
                        className="h-4 w-4 rounded border-input"
                      />
                      Publicar automaticamente em EVORATICKETS e Eventos
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={createFeatured}
                        onChange={(e) => setCreateFeatured(e.target.checked)}
                        className="h-4 w-4 rounded border-input"
                      />
                      Destacar nos banners da página principal
                    </label>
                  </div>
                  <div>
                    <Label>Descrição completa (Negrito, Itálico, Emoticons e Imagens)</Label>
                    <div className="mt-1">
                      <RichTextEditor
                        value={createDescriptionHtml}
                        onChange={setCreateDescriptionHtml}
                        onUploadInlineImage={uploadEventMediaFile}
                      />
                    </div>
                  </div>
                  <Button type="submit" disabled={createMutation.isPending} className="w-full">
                    {createMutation.isPending ? "Criando…" : "Criar evento"}
                  </Button>
                </form>
              </section>

              <section className="space-y-6 lg:col-span-2">
                {!selectedEventId || !detailsQuery.data ? (
                  <div className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
                    Selecione ou crie um evento para gerenciar locais, programação, tarefas e
                    documentos.
                  </div>
                ) : (
                  <div className="space-y-8">
                    <div className="rounded-lg border border-border bg-card p-5">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <h2 className="font-display text-2xl font-semibold">
                            {detailsQuery.data.event.title}
                          </h2>
                          <p className="font-mono text-xs text-muted-foreground">
                            /{detailsQuery.data.event.slug} ·{" "}
                            {detailsQuery.data.event.event_categories?.name ?? "Sem categoria"}
                          </p>
                        </div>
                        {detailsQuery.data.canUpdate && (
                          <select
                            aria-label="Situação do evento"
                            value={detailsQuery.data.event.status}
                            disabled={statusMutation.isPending}
                            onChange={(e) =>
                              statusMutation.mutate({
                                data: {
                                  organizationId: selectedOrg.id,
                                  eventId: detailsQuery.data!.event.id,
                                  status: e.target.value as (typeof EVENT_STATUSES)[number],
                                },
                              })
                            }
                            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                          >
                            {EVENT_STATUSES.map((s) => (
                              <option
                                key={s}
                                value={s}
                                disabled={s === "published" && !detailsQuery.data!.canPublish}
                              >
                                {EVENT_STATUS_LABELS[s]}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                      {detailsQuery.data.event.description && (
                        <p className="mt-3 text-sm text-muted-foreground">
                          {detailsQuery.data.event.description}
                        </p>
                      )}
                      {detailsQuery.data.canUpdate && (
                        <form
                          key={detailsQuery.data.event.id}
                          className="mt-4 grid gap-3 rounded-lg border border-border bg-background/60 p-4 sm:grid-cols-4"
                          onSubmit={(e) => {
                            e.preventDefault();
                            const fd = new FormData(e.currentTarget);
                            highlightMutation.mutate({
                              data: {
                                organizationId: selectedOrg.id,
                                eventId: detailsQuery.data!.event.id,
                                bannerUrl: String(fd.get("bannerUrl") ?? "").trim() || null,
                                featured: fd.get("featured") === "on",
                                featuredOrder: Number(fd.get("featuredOrder") ?? 0) || 0,
                                featuredTagline:
                                  String(fd.get("featuredTagline") ?? "").trim() || null,
                              },
                            });
                          }}
                        >
                          <div className="sm:col-span-2">
                            <Label htmlFor="ev-banner-url">
                              URL do Banner (Home &amp; Vitrine)
                            </Label>
                            <Input
                              id="ev-banner-url"
                              name="bannerUrl"
                              type="url"
                              defaultValue={detailsQuery.data.event.banner_url ?? ""}
                              placeholder="https://..."
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label htmlFor="ev-featured-tagline">Chamada do Destaque</Label>
                            <Input
                              id="ev-featured-tagline"
                              name="featuredTagline"
                              defaultValue={detailsQuery.data.event.featured_tagline ?? ""}
                              placeholder="1º lote disponível"
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label htmlFor="ev-featured-order">Ordem</Label>
                            <Input
                              id="ev-featured-order"
                              name="featuredOrder"
                              type="number"
                              min={0}
                              defaultValue={detailsQuery.data.event.featured_order ?? 0}
                              className="mt-1"
                            />
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-4">
                            <label className="flex items-center gap-2 text-xs text-foreground">
                              <input
                                type="checkbox"
                                name="featured"
                                defaultChecked={Boolean(detailsQuery.data.event.featured)}
                                className="h-4 w-4 rounded border-input"
                              />
                              Exibir nos Banners em Destaque da página principal (quando publicado e
                              público)
                            </label>
                            <Button
                              type="submit"
                              size="sm"
                              variant="outline"
                              disabled={highlightMutation.isPending}
                            >
                              {highlightMutation.isPending ? "Salvando..." : "Salvar Destaque"}
                            </Button>
                          </div>
                        </form>
                      )}
                    </div>

                    <div className="grid gap-6 md:grid-cols-2">
                      <div className="space-y-3 rounded-lg border border-border bg-card p-4">
                        <h3 className="font-display text-lg font-semibold">Locais</h3>
                        <ul className="space-y-2 text-sm">
                          {detailsQuery.data.locations.map((loc) => (
                            <li key={loc.id} className="rounded border border-border p-2">
                              <div className="font-medium">{loc.name}</div>
                              <div className="text-xs text-muted-foreground">
                                {loc.city ?? ""} {loc.address_line ? `· ${loc.address_line}` : ""}
                              </div>
                            </li>
                          ))}
                        </ul>
                        {detailsQuery.data.canUpdate && (
                          <form onSubmit={handleAddLocation} className="space-y-2 pt-2">
                            <Input name="name" placeholder="Nome do local *" required />
                            <Input name="city" placeholder="Cidade (ex: Belo Horizonte)" />
                            <Input name="addressLine" placeholder="Endereço" />
                            <Button type="submit" size="sm" variant="outline">
                              Adicionar local
                            </Button>
                          </form>
                        )}
                      </div>

                      <div className="space-y-3 rounded-lg border border-border bg-card p-4">
                        <h3 className="font-display text-lg font-semibold">Programação</h3>
                        <ul className="space-y-2 text-sm">
                          {detailsQuery.data.schedules.map((sch) => (
                            <li key={sch.id} className="rounded border border-border p-2">
                              <div className="font-medium">{sch.title}</div>
                              <div className="font-mono text-xs text-muted-foreground">
                                {new Date(sch.starts_at).toLocaleString("pt-BR")}
                                {sch.speaker_or_owner ? ` · ${sch.speaker_or_owner}` : ""}
                              </div>
                            </li>
                          ))}
                        </ul>
                        {detailsQuery.data.canUpdate && (
                          <form onSubmit={handleAddSchedule} className="space-y-2 pt-2">
                            <Input name="title" placeholder="Atividade / Bloco *" required />
                            <Input name="startsAt" type="datetime-local" required />
                            <Input name="speakerOrOwner" placeholder="Palestrante / Responsável" />
                            <Button type="submit" size="sm" variant="outline">
                              Adicionar programação
                            </Button>
                          </form>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2">
                      <div className="space-y-3 rounded-lg border border-border bg-card p-4">
                        <h3 className="font-display text-lg font-semibold">Tarefas operacionais</h3>
                        <ul className="space-y-2 text-sm">
                          {detailsQuery.data.tasks.map((task) => (
                            <li
                              key={task.id}
                              className="flex items-center justify-between gap-2 rounded border border-border p-2"
                            >
                              <div>
                                <div className="font-medium">{task.title}</div>
                                <div className="text-xs text-muted-foreground">
                                  Prioridade: {task.priority}
                                </div>
                              </div>
                              <select
                                aria-label={`Status da tarefa ${task.title}`}
                                value={task.status}
                                onChange={(e) =>
                                  taskStatusMutation.mutate({
                                    data: {
                                      taskId: task.id,
                                      status: e.target.value as (typeof TASK_STATUSES)[number],
                                    },
                                  })
                                }
                                className="h-8 rounded border border-input bg-background px-2 text-xs"
                              >
                                {TASK_STATUSES.map((ts) => (
                                  <option key={ts} value={ts}>
                                    {ts}
                                  </option>
                                ))}
                              </select>
                            </li>
                          ))}
                        </ul>
                        {detailsQuery.data.canUpdate && (
                          <form onSubmit={handleAddTask} className="space-y-2 pt-2">
                            <Input name="title" placeholder="Nova tarefa *" required />
                            <div className="grid grid-cols-2 gap-2">
                              <select
                                name="priority"
                                defaultValue="medium"
                                className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                              >
                                {TASK_PRIORITIES.map((p) => (
                                  <option key={p} value={p}>
                                    {p}
                                  </option>
                                ))}
                              </select>
                              <Input name="dueAt" type="datetime-local" />
                            </div>
                            <Button type="submit" size="sm" variant="outline">
                              Criar tarefa
                            </Button>
                          </form>
                        )}
                      </div>

                      <div className="space-y-3 rounded-lg border border-border bg-card p-4">
                        <h3 className="font-display text-lg font-semibold">Documentos privados</h3>
                        <ul className="space-y-2 text-sm">
                          {detailsQuery.data.documents.map((doc) => (
                            <li
                              key={doc.id}
                              className="flex items-center justify-between gap-2 rounded border border-border p-2"
                            >
                              <div>
                                <div className="font-medium">{doc.title}</div>
                                <div className="text-xs text-muted-foreground">{doc.category}</div>
                              </div>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={async () => {
                                  const res = await getDocSignedUrlFn({
                                    data: { documentId: doc.id },
                                  });
                                  window.open(res.url, "_blank", "noopener,noreferrer");
                                }}
                              >
                                Abrir
                              </Button>
                            </li>
                          ))}
                        </ul>
                        {detailsQuery.data.canUpdate && (
                          <form onSubmit={handleDocumentUpload} className="space-y-2 pt-2">
                            <Input name="title" placeholder="Título do documento *" required />
                            <select
                              value={docCategory}
                              onChange={(e) =>
                                setDocCategory(
                                  e.target.value as (typeof DOCUMENT_CATEGORIES)[number],
                                )
                              }
                              className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                            >
                              {DOCUMENT_CATEGORIES.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                            <Input name="file" type="file" required />
                            <Button
                              type="submit"
                              size="sm"
                              variant="outline"
                              disabled={uploadingDoc}
                            >
                              {uploadingDoc ? "Enviando…" : "Enviar documento"}
                            </Button>
                          </form>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </section>
    </SiteShell>
  );
}
