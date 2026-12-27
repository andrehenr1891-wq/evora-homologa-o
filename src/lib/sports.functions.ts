import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  createPhotoAssetSchema,
  createPhotoGallerySchema,
  createSportsCategorySchema,
  createSportsRegistrationSchema,
} from "@/modules/sports/schemas";

export const getSportsPhotoOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ organizationId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const [categoriesRes, regsRes, galleriesRes, assetsRes, eventsRes, canManageRes] =
      await Promise.all([
        context.supabase
          .from("sports_categories")
          .select("*, events(title)")
          .eq("organization_id", data.organizationId)
          .order("name"),
        context.supabase
          .from("sports_registrations")
          .select("*, sports_categories(name, modality, distance_km), events(title)")
          .eq("organization_id", data.organizationId)
          .order("bib_number", { ascending: true, nullsFirst: false })
          .limit(200),
        context.supabase
          .from("photo_galleries")
          .select("*, events(title)")
          .eq("organization_id", data.organizationId)
          .order("created_at", { ascending: false }),
        context.supabase
          .from("photo_assets")
          .select("*, photo_galleries(title)")
          .eq("organization_id", data.organizationId)
          .order("created_at", { ascending: false })
          .limit(100),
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

    if (categoriesRes.error || regsRes.error || galleriesRes.error) {
      throw new Error("Não foi possível carregar eventos esportivos e fotografia.");
    }

    return {
      categories: categoriesRes.data ?? [],
      registrations: regsRes.data ?? [],
      galleries: galleriesRes.data ?? [],
      assets: assetsRes.data ?? [],
      events: eventsRes.data ?? [],
      canManage: Boolean(canManageRes.data),
    };
  });

export const createSportsCategory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createSportsCategorySchema)
  .handler(async ({ context, data }) => {
    const payload: {
      organization_id: string;
      event_id: string;
      name: string;
      modality: string;
      created_by: string;
      distance_km?: number;
    } = {
      organization_id: data.organizationId,
      event_id: data.eventId,
      name: data.name,
      modality: data.modality,
      created_by: context.userId,
    };
    if (data.distanceKm !== undefined) payload.distance_km = data.distanceKm;

    const { data: created, error } = await context.supabase
      .from("sports_categories")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível criar a categoria esportiva.");
    return { id: created.id };
  });

export const createSportsRegistration = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createSportsRegistrationSchema)
  .handler(async ({ context, data }) => {
    const payload: {
      organization_id: string;
      event_id: string;
      category_id: string;
      athlete_name: string;
      created_by: string;
      athlete_email?: string;
      team_name?: string;
      tshirt_size?: string;
      bib_number?: number;
    } = {
      organization_id: data.organizationId,
      event_id: data.eventId,
      category_id: data.categoryId,
      athlete_name: data.athleteName,
      created_by: context.userId,
    };
    if (data.athleteEmail) payload.athlete_email = data.athleteEmail;
    if (data.teamName) payload.team_name = data.teamName;
    if (data.tshirtSize) payload.tshirt_size = data.tshirtSize;
    if (data.bibNumber !== undefined) payload.bib_number = data.bibNumber;

    const { data: created, error } = await context.supabase
      .from("sports_registrations")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) {
      throw new Error(
        "Não foi possível registrar o atleta (verifique duplicidade de número de peito).",
      );
    }
    return { id: created.id };
  });

export const markKitPickedUp = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ registrationId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("sports_registrations")
      .update({ kit_picked_up_at: new Date().toISOString() })
      .eq("id", data.registrationId);
    if (error) throw new Error("Não foi possível registrar a retirada do kit.");
    return { ok: true };
  });

export const createPhotoGallery = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createPhotoGallerySchema)
  .handler(async ({ context, data }) => {
    const payload: {
      organization_id: string;
      event_id: string;
      title: string;
      published: boolean;
      created_by: string;
      description?: string;
    } = {
      organization_id: data.organizationId,
      event_id: data.eventId,
      title: data.title,
      published: data.published,
      created_by: context.userId,
    };
    if (data.description) payload.description = data.description;

    const { data: created, error } = await context.supabase
      .from("photo_galleries")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível criar a galeria.");
    return { id: created.id };
  });

export const registerPhotoAsset = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createPhotoAssetSchema)
  .handler(async ({ context, data }) => {
    const payload: {
      organization_id: string;
      gallery_id: string;
      title: string;
      storage_path: string;
      price_cents: number;
      uploaded_by: string;
      bib_tag?: string;
    } = {
      organization_id: data.organizationId,
      gallery_id: data.galleryId,
      title: data.title,
      storage_path: data.storagePath,
      price_cents: data.priceCents,
      uploaded_by: context.userId,
    };
    if (data.bibTag) payload.bib_tag = data.bibTag;

    const { data: created, error } = await context.supabase
      .from("photo_assets")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível registrar a foto.");
    return { id: created.id };
  });

export const getPhotoSignedUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ assetId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { data: asset, error } = await context.supabase
      .from("photo_assets")
      .select("storage_path")
      .eq("id", data.assetId)
      .single();
    if (error || !asset) throw new Error("Foto não encontrada.");

    const { data: signed, error: signErr } = await context.supabase.storage
      .from("event-photos")
      .createSignedUrl(asset.storage_path, 60);
    if (signErr || !signed?.signedUrl) {
      throw new Error("Não foi possível gerar link temporário da foto.");
    }
    return { url: signed.signedUrl };
  });
