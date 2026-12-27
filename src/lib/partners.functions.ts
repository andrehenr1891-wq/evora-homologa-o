import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  createDeliverableSchema,
  createEngagementSchema,
  createSponsorSchema,
  createSponsorshipContractSchema,
  createSupplierSchema,
  updateContractStatusSchema,
  updateDeliverableStatusSchema,
  updateEngagementStatusSchema,
} from "@/modules/partners/schemas";

export const getPartnersOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ organizationId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const [suppliersRes, engagementsRes, sponsorsRes, contractsRes, eventsRes, canUpdateRes] =
      await Promise.all([
        context.supabase
          .from("suppliers")
          .select("*")
          .eq("organization_id", data.organizationId)
          .order("name"),
        context.supabase
          .from("event_supplier_engagements")
          .select("*, suppliers(name), events(title)")
          .eq("organization_id", data.organizationId)
          .order("created_at", { ascending: false }),
        context.supabase
          .from("sponsors")
          .select("*")
          .eq("organization_id", data.organizationId)
          .order("name"),
        context.supabase
          .from("sponsorship_contracts")
          .select("*, sponsors(name), events(title), sponsorship_deliverables(*)")
          .eq("organization_id", data.organizationId)
          .order("created_at", { ascending: false }),
        context.supabase
          .from("events")
          .select("id, title")
          .eq("organization_id", data.organizationId)
          .order("title"),
        context.supabase.rpc("has_org_permission", {
          org: data.organizationId,
          perm_code: "events.update",
        }),
      ]);

    if (suppliersRes.error || engagementsRes.error || sponsorsRes.error || contractsRes.error) {
      throw new Error("Não foi possível carregar fornecedores e patrocinadores.");
    }

    return {
      suppliers: suppliersRes.data ?? [],
      engagements: engagementsRes.data ?? [],
      sponsors: sponsorsRes.data ?? [],
      contracts: contractsRes.data ?? [],
      events: eventsRes.data ?? [],
      canManage: Boolean(canUpdateRes.data),
    };
  });

export const createSupplier = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createSupplierSchema)
  .handler(async ({ context, data }) => {
    const payload: {
      organization_id: string;
      name: string;
      category: string;
      created_by: string;
      email?: string;
      phone?: string;
      service_region?: string;
    } = {
      organization_id: data.organizationId,
      name: data.name,
      category: data.category,
      created_by: context.userId,
    };
    if (data.email) payload.email = data.email;
    if (data.phone) payload.phone = data.phone;
    if (data.serviceRegion) payload.service_region = data.serviceRegion;

    const { data: created, error } = await context.supabase
      .from("suppliers")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível cadastrar o fornecedor.");
    return { id: created.id };
  });

export const createSupplierEngagement = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createEngagementSchema)
  .handler(async ({ context, data }) => {
    const payload: {
      organization_id: string;
      event_id: string;
      supplier_id: string;
      service_description: string;
      created_by: string;
      quoted_amount_cents?: number;
    } = {
      organization_id: data.organizationId,
      event_id: data.eventId,
      supplier_id: data.supplierId,
      service_description: data.serviceDescription,
      created_by: context.userId,
    };
    if (data.quotedAmountCents !== undefined) {
      payload.quoted_amount_cents = data.quotedAmountCents;
    }

    const { data: created, error } = await context.supabase
      .from("event_supplier_engagements")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível vincular o fornecedor ao evento.");
    return { id: created.id };
  });

export const updateSupplierEngagementStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(updateEngagementStatusSchema)
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("event_supplier_engagements")
      .update({ status: data.status })
      .eq("id", data.engagementId);
    if (error) throw new Error("Não foi possível atualizar o status da contratação.");
    return { ok: true };
  });

export const createSponsor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createSponsorSchema)
  .handler(async ({ context, data }) => {
    const payload: {
      organization_id: string;
      name: string;
      created_by: string;
      contact_name?: string;
      contact_email?: string;
      segment?: string;
    } = {
      organization_id: data.organizationId,
      name: data.name,
      created_by: context.userId,
    };
    if (data.contactName) payload.contact_name = data.contactName;
    if (data.contactEmail) payload.contact_email = data.contactEmail;
    if (data.segment) payload.segment = data.segment;

    const { data: created, error } = await context.supabase
      .from("sponsors")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível cadastrar o patrocinador.");
    return { id: created.id };
  });

export const createSponsorshipContract = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createSponsorshipContractSchema)
  .handler(async ({ context, data }) => {
    const { data: created, error } = await context.supabase
      .from("sponsorship_contracts")
      .insert({
        organization_id: data.organizationId,
        event_id: data.eventId,
        sponsor_id: data.sponsorId,
        package_name: data.packageName,
        amount_cents: data.amountCents,
        created_by: context.userId,
      })
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível criar a cota de patrocínio.");
    return { id: created.id };
  });

export const updateSponsorshipContractStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(updateContractStatusSchema)
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("sponsorship_contracts")
      .update({ status: data.status })
      .eq("id", data.contractId);
    if (error) throw new Error("Não foi possível atualizar o status do patrocínio.");
    return { ok: true };
  });

export const createSponsorshipDeliverable = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createDeliverableSchema)
  .handler(async ({ context, data }) => {
    const { data: created, error } = await context.supabase
      .from("sponsorship_deliverables")
      .insert({
        organization_id: data.organizationId,
        contract_id: data.contractId,
        title: data.title,
      })
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível adicionar a contrapartida.");
    return { id: created.id };
  });

export const updateSponsorshipDeliverableStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(updateDeliverableStatusSchema)
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("sponsorship_deliverables")
      .update({ status: data.status })
      .eq("id", data.deliverableId);
    if (error) throw new Error("Não foi possível atualizar a entrega.");
    return { ok: true };
  });
