import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { sanitizeEventHtml } from "@/lib/sanitize-html";
import {
  createEventDocumentSchema,
  createEventLocationSchema,
  createEventScheduleSchema,
  createEventSchema,
  createEventTaskSchema,
  eventScopedSchema,
  orgScopedSchema,
  updateEventStatusSchema,
  updateEventTaskStatusSchema,
  updateEventHighlightSchema,
} from "@/modules/events/schemas";

export const listEventCategories = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("event_categories")
      .select("id, slug, name")
      .eq("active", true)
      .order("name");
    if (error) throw new Error("Não foi possível carregar as categorias de eventos.");
    return data ?? [];
  });

export const getOrganizationDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(orgScopedSchema)
  .handler(async ({ context, data }) => {
    const [eventsRes, tasksRes, membersRes] = await Promise.all([
      context.supabase
        .from("events")
        .select("id, status, starts_at")
        .eq("organization_id", data.organizationId),
      context.supabase
        .from("event_tasks")
        .select("id, status")
        .eq("organization_id", data.organizationId),
      context.supabase
        .from("organization_members")
        .select("id")
        .eq("organization_id", data.organizationId)
        .eq("active", true),
    ]);

    if (eventsRes.error) throw new Error("Não foi possível carregar os indicadores de eventos.");

    const events = eventsRes.data ?? [];
    const tasks = tasksRes.data ?? [];
    const now = Date.now();

    const activeEvents = events.filter((e) =>
      ["planning", "pending_approval", "published", "in_progress"].includes(e.status),
    ).length;
    const upcomingEvents = events.filter(
      (e) =>
        e.starts_at &&
        new Date(e.starts_at).getTime() >= now &&
        !["cancelled", "completed"].includes(e.status),
    ).length;
    const completedEvents = events.filter((e) => e.status === "completed").length;
    const openTasks = tasks.filter((t) =>
      ["todo", "in_progress", "blocked"].includes(t.status),
    ).length;

    return {
      totalEvents: events.length,
      activeEvents,
      upcomingEvents,
      completedEvents,
      openTasks,
      activeMembers: membersRes.data?.length ?? 0,
    };
  });

export const listOrganizationEvents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(orgScopedSchema)
  .handler(async ({ context, data }) => {
    const { data: events, error } = await context.supabase
      .from("events")
      .select(
        "id, organization_id, category_id, title, slug, status, visibility, starts_at, ends_at, capacity, created_at, event_categories ( name )",
      )
      .eq("organization_id", data.organizationId)
      .order("created_at", { ascending: false });
    if (error) throw new Error("Não foi possível listar os eventos.");
    return events ?? [];
  });

export const getEventDetails = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(eventScopedSchema)
  .handler(async ({ context, data }) => {
    const [eventRes, locationsRes, schedulesRes, tasksRes, docsRes, canUpdateRes, canPublishRes] =
      await Promise.all([
        context.supabase
          .from("events")
          .select("*, event_categories ( name )")
          .eq("id", data.eventId)
          .eq("organization_id", data.organizationId)
          .single(),
        context.supabase
          .from("event_locations")
          .select("*")
          .eq("event_id", data.eventId)
          .order("created_at"),
        context.supabase
          .from("event_schedules")
          .select("*")
          .eq("event_id", data.eventId)
          .order("starts_at")
          .order("sort_order"),
        context.supabase
          .from("event_tasks")
          .select("*")
          .eq("event_id", data.eventId)
          .order("created_at", { ascending: false }),
        context.supabase
          .from("event_documents")
          .select("*")
          .eq("event_id", data.eventId)
          .order("created_at", { ascending: false }),
        context.supabase.rpc("has_org_permission", {
          org: data.organizationId,
          perm_code: "events.update",
        }),
        context.supabase.rpc("has_org_permission", {
          org: data.organizationId,
          perm_code: "events.publish",
        }),
      ]);

    if (eventRes.error || !eventRes.data) {
      throw new Error("Evento não encontrado ou sem permissão de acesso.");
    }

    return {
      event: eventRes.data,
      locations: locationsRes.data ?? [],
      schedules: schedulesRes.data ?? [],
      tasks: tasksRes.data ?? [],
      documents: docsRes.data ?? [],
      canUpdate: Boolean(canUpdateRes.data),
      canPublish: Boolean(canPublishRes.data),
    };
  });

export const createEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createEventSchema)
  .handler(async ({ context, data }) => {
    const { data: limitCheck } = await context.supabase.rpc("check_organization_plan_limit", {
      p_org_id: data.organizationId,
      p_resource: "events",
    });
    if (
      limitCheck &&
      typeof limitCheck === "object" &&
      !Array.isArray(limitCheck) &&
      limitCheck["allowed"] === false
    ) {
      throw new Error(
        "Limite de eventos do plano atual atingido. Solicite upgrade em Plano & Assinatura.",
      );
    }

    let initialStatus: "draft" | "published" = "draft";
    if (data.publishNow) {
      const { data: canPublish } = await context.supabase.rpc("has_org_permission", {
        org: data.organizationId,
        perm_code: "events.publish",
      });
      if (canPublish) initialStatus = "published";
    }

    const insertPayload: {
      organization_id: string;
      title: string;
      slug: string;
      created_by: string;
      status: "draft" | "published";
      visibility: "private" | "unlisted" | "public";
      featured: boolean;
      category_id?: string;
      description?: string;
      starts_at?: string;
      ends_at?: string;
      capacity?: number;
      banner_url?: string;
      featured_tagline?: string;
    } = {
      organization_id: data.organizationId,
      title: data.title,
      slug: data.slug,
      created_by: context.userId,
      status: initialStatus,
      visibility: data.visibility,
      featured: data.featured,
    };
    if (data.categoryId) insertPayload.category_id = data.categoryId;
    if (data.description) insertPayload.description = sanitizeEventHtml(data.description);
    if (data.startsAt) insertPayload.starts_at = data.startsAt;
    if (data.endsAt) insertPayload.ends_at = data.endsAt;
    if (data.capacity !== undefined) insertPayload.capacity = data.capacity;
    if (data.bannerUrl) insertPayload.banner_url = data.bannerUrl;
    if (data.featuredTagline) insertPayload.featured_tagline = data.featuredTagline;

    const { data: created, error } = await context.supabase
      .from("events")
      .insert(insertPayload)
      .select("id")
      .single();

    if (error || !created) {
      throw new Error("Não foi possível criar o evento. Verifique permissões e unicidade do slug.");
    }
    return { id: created.id };
  });

export const updateEventStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(updateEventStatusSchema)
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("events")
      .update({ status: data.status })
      .eq("id", data.eventId)
      .eq("organization_id", data.organizationId);
    if (error) {
      throw new Error("Não foi possível alterar a situação do evento. Confira sua permissão.");
    }
    return { ok: true };
  });

export const addEventLocation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createEventLocationSchema)
  .handler(async ({ context, data }) => {
    const payload: {
      organization_id: string;
      event_id: string;
      name: string;
      is_online: boolean;
      address_line?: string;
      city?: string;
      state?: string;
      online_url?: string;
    } = {
      organization_id: data.organizationId,
      event_id: data.eventId,
      name: data.name,
      is_online: data.isOnline,
    };
    if (data.addressLine) payload.address_line = data.addressLine;
    if (data.city) payload.city = data.city;
    if (data.state) payload.state = data.state;
    if (data.onlineUrl) payload.online_url = data.onlineUrl;

    const { data: created, error } = await context.supabase
      .from("event_locations")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível adicionar o local.");
    return { id: created.id };
  });

export const addEventSchedule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createEventScheduleSchema)
  .handler(async ({ context, data }) => {
    const payload: {
      organization_id: string;
      event_id: string;
      title: string;
      starts_at: string;
      ends_at?: string;
      location_name?: string;
      speaker_or_owner?: string;
    } = {
      organization_id: data.organizationId,
      event_id: data.eventId,
      title: data.title,
      starts_at: data.startsAt,
    };
    if (data.endsAt) payload.ends_at = data.endsAt;
    if (data.locationName) payload.location_name = data.locationName;
    if (data.speakerOrOwner) payload.speaker_or_owner = data.speakerOrOwner;

    const { data: created, error } = await context.supabase
      .from("event_schedules")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível adicionar o item de programação.");
    return { id: created.id };
  });

export const createEventTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createEventTaskSchema)
  .handler(async ({ context, data }) => {
    const payload: {
      organization_id: string;
      event_id: string;
      title: string;
      priority: string;
      created_by: string;
      description?: string;
      due_at?: string;
    } = {
      organization_id: data.organizationId,
      event_id: data.eventId,
      title: data.title,
      priority: data.priority,
      created_by: context.userId,
    };
    if (data.description) payload.description = data.description;
    if (data.dueAt) payload.due_at = data.dueAt;

    const { data: created, error } = await context.supabase
      .from("event_tasks")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível criar a tarefa.");
    return { id: created.id };
  });

export const updateEventTaskStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(updateEventTaskStatusSchema)
  .handler(async ({ context, data }) => {
    const payload: { status: string; completed_at?: string | null } = {
      status: data.status,
      completed_at: data.status === "done" ? new Date().toISOString() : null,
    };
    const { error } = await context.supabase
      .from("event_tasks")
      .update(payload)
      .eq("id", data.taskId);
    if (error) throw new Error("Não foi possível atualizar a tarefa.");
    return { ok: true };
  });

export const registerEventDocument = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createEventDocumentSchema)
  .handler(async ({ context, data }) => {
    const payload: {
      organization_id: string;
      event_id: string;
      title: string;
      category: string;
      storage_path: string;
      uploaded_by: string;
      mime_type?: string;
      size_bytes?: number;
    } = {
      organization_id: data.organizationId,
      event_id: data.eventId,
      title: data.title,
      category: data.category,
      storage_path: data.storagePath,
      uploaded_by: context.userId,
    };
    if (data.mimeType) payload.mime_type = data.mimeType;
    if (data.sizeBytes !== undefined) payload.size_bytes = data.sizeBytes;

    const { data: created, error } = await context.supabase
      .from("event_documents")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível registrar o documento.");
    return { id: created.id };
  });

export const getEventDocumentSignedUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ documentId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { data: doc, error } = await context.supabase
      .from("event_documents")
      .select("storage_path")
      .eq("id", data.documentId)
      .single();
    if (error || !doc) throw new Error("Documento não encontrado.");

    const { data: signed, error: signErr } = await context.supabase.storage
      .from("event-documents")
      .createSignedUrl(doc.storage_path, 60);
    if (signErr || !signed?.signedUrl) {
      throw new Error("Não foi possível gerar o link temporário do documento.");
    }
    return { url: signed.signedUrl };
  });

export const updateEventHighlight = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(updateEventHighlightSchema)
  .handler(async ({ context, data }) => {
    const { data: updated, error } = await context.supabase
      .from("events")
      .update({
        banner_url: data.bannerUrl ?? null,
        featured: data.featured,
        featured_order: data.featuredOrder,
        featured_tagline: data.featuredTagline ?? null,
      })
      .eq("id", data.eventId)
      .eq("organization_id", data.organizationId)
      .select("id, featured, featured_order, banner_url")
      .single();

    if (error || !updated) {
      throw new Error(error?.message ?? "Não foi possível atualizar o destaque do evento.");
    }
    return updated;
  });
