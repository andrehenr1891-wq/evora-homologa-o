import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  PRODUCTION_PROJECT_STATUSES,
  SERVICE_REQUEST_STATUSES,
  createCrmActivitySchema,
  createCrmProposalSchema,
  createProductionProjectSchema,
  createServiceRequestSchema,
} from "@/modules/production/schemas";

export const getProductionOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ organizationId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const [catalogRes, requestsRes, projectsRes, eventsRes, canManageRes] = await Promise.all([
      context.supabase.from("service_catalog").select("*").eq("active", true).order("name"),
      context.supabase
        .from("service_requests")
        .select("*, service_catalog(name), events(title)")
        .eq("organization_id", data.organizationId)
        .order("created_at", { ascending: false }),
      context.supabase
        .from("production_projects")
        .select("*, events(title)")
        .eq("organization_id", data.organizationId)
        .order("created_at", { ascending: false }),
      context.supabase
        .from("events")
        .select("id, title")
        .eq("organization_id", data.organizationId)
        .order("title"),
      context.supabase.rpc("has_org_permission", {
        org: data.organizationId,
        perm_code: "production.manage",
      }),
    ]);

    if (catalogRes.error || requestsRes.error || projectsRes.error) {
      throw new Error("Não foi possível carregar o EVORA Production.");
    }

    return {
      catalog: catalogRes.data ?? [],
      requests: requestsRes.data ?? [],
      projects: projectsRes.data ?? [],
      events: eventsRes.data ?? [],
      canManage: Boolean(canManageRes.data),
    };
  });

export const createServiceRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createServiceRequestSchema)
  .handler(async ({ context, data }) => {
    const payload: {
      organization_id: string;
      title: string;
      brief: string;
      created_by: string;
      service_id?: string;
      event_id?: string;
    } = {
      organization_id: data.organizationId,
      title: data.title,
      brief: data.brief,
      created_by: context.userId,
    };
    if (data.serviceId) payload.service_id = data.serviceId;
    if (data.eventId) payload.event_id = data.eventId;

    const { data: created, error } = await context.supabase
      .from("service_requests")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível enviar a solicitação de produção.");
    return { id: created.id };
  });

export const createProductionProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createProductionProjectSchema)
  .handler(async ({ context, data }) => {
    const payload: {
      organization_id: string;
      title: string;
      created_by: string;
      event_id?: string;
      request_id?: string;
      scope_summary?: string;
    } = {
      organization_id: data.organizationId,
      title: data.title,
      created_by: context.userId,
    };
    if (data.eventId) payload.event_id = data.eventId;
    if (data.requestId) payload.request_id = data.requestId;
    if (data.scopeSummary) payload.scope_summary = data.scopeSummary;

    const { data: created, error } = await context.supabase
      .from("production_projects")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível criar o projeto de produção.");
    return { id: created.id };
  });

export const updateProductionProjectStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.string().uuid(), status: z.enum(PRODUCTION_PROJECT_STATUSES) }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("production_projects")
      .update({ status: data.status })
      .eq("id", data.id);
    if (error) throw new Error("Não foi possível atualizar o status do projeto.");
    return { ok: true };
  });

export const updateServiceRequestStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.string().uuid(), status: z.enum(SERVICE_REQUEST_STATUSES) }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("service_requests")
      .update({ status: data.status })
      .eq("id", data.id);
    if (error) throw new Error("Não foi possível atualizar a solicitação.");
    return { ok: true };
  });

export const addCrmActivity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createCrmActivitySchema)
  .handler(async ({ context, data }) => {
    const { data: created, error } = await context.supabase
      .from("crm_activities")
      .insert({
        lead_id: data.leadId,
        activity_type: data.activityType,
        summary: data.summary,
        created_by: context.userId,
      })
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível registrar a atividade no CRM.");
    return { id: created.id };
  });

export const createCrmProposal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createCrmProposalSchema)
  .handler(async ({ context, data }) => {
    const payload: {
      lead_id: string;
      title: string;
      amount_cents: number;
      created_by: string;
      notes?: string;
    } = {
      lead_id: data.leadId,
      title: data.title,
      amount_cents: data.amountCents,
      created_by: context.userId,
    };
    if (data.notes) payload.notes = data.notes;

    const { data: created, error } = await context.supabase
      .from("crm_proposals")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível criar a proposta comercial.");
    return { id: created.id };
  });
