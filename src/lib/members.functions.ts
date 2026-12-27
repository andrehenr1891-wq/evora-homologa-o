import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  acceptInvitationSchema,
  createInvitationSchema,
  privacyRequestSchema,
} from "@/modules/identity/rbac";

const orgIdSchema = z.object({ organizationId: z.uuid() });
const invitationIdSchema = z.object({ invitationId: z.uuid() });

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function generateSecureToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export const listOrganizationMembers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(orgIdSchema)
  .handler(async ({ context, data }) => {
    const { data: canView, error: permErr } = await context.supabase.rpc("has_org_permission", {
      org: data.organizationId,
      perm_code: "organization.members.view",
    });
    if (permErr || !canView) return [];

    const { data: members, error } = await context.supabase
      .from("organization_members")
      .select("id, user_id, active, created_at, member_roles(role_id, roles(code, description))")
      .eq("organization_id", data.organizationId)
      .order("created_at");
    if (error) throw new Error("Não foi possível carregar os membros.");
    return members ?? [];
  });

export const listOrganizationInvitations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(orgIdSchema)
  .handler(async ({ context, data }) => {
    const { data: canInvite, error: permErr } = await context.supabase.rpc("has_org_permission", {
      org: data.organizationId,
      perm_code: "organization.members.invite",
    });
    if (permErr || !canInvite) return [];

    const { data: invitations, error } = await context.supabase
      .from("invitations")
      .select("id, email, status, expires_at, created_at")
      .eq("organization_id", data.organizationId)
      .order("created_at", { ascending: false });
    if (error) throw new Error("Não foi possível carregar os convites.");
    return invitations ?? [];
  });

export const createOrganizationInvitation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createInvitationSchema)
  .handler(async ({ context, data }) => {
    const rawToken = generateSecureToken();
    const tokenHash = await sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + data.expiresInDays * 86_400_000).toISOString();

    const { data: invitationId, error } = await context.supabase.rpc("create_invitation", {
      org: data.organizationId,
      invite_email: data.email,
      role_codes: data.roles,
      p_token_hash: tokenHash,
      p_expires_at: expiresAt,
    });

    if (error || !invitationId) {
      throw new Error("Não foi possível criar o convite. Confira sua permissão e os dados.");
    }

    return { id: invitationId, token: rawToken };
  });

export const revokeOrganizationInvitation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(invitationIdSchema)
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.rpc("revoke_invitation", {
      target_invitation_id: data.invitationId,
    });
    if (error) throw new Error("Não foi possível revogar o convite.");
    return { ok: true };
  });

export const acceptOrganizationInvitation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(acceptInvitationSchema)
  .handler(async ({ context, data }) => {
    const tokenHash = await sha256Hex(data.token);
    const { data: orgId, error } = await context.supabase.rpc("accept_invitation", {
      raw_token_hash: tokenHash,
    });
    if (error || !orgId) {
      throw new Error("Convite inválido, expirado ou destinado a outro e-mail.");
    }
    return { organizationId: orgId };
  });

export const listOwnPrivacyRequests = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("privacy_requests")
      .select("id, request_type, status, notes, requested_at, resolved_at")
      .eq("user_id", context.userId)
      .order("requested_at", { ascending: false });
    if (error) throw new Error("Não foi possível carregar suas solicitações LGPD.");
    return data ?? [];
  });

export const createOwnPrivacyRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(privacyRequestSchema)
  .handler(async ({ context, data }) => {
    const { data: created, error } = await context.supabase
      .from("privacy_requests")
      .insert({
        user_id: context.userId,
        request_type: data.requestType,
        ...(data.notes ? { notes: data.notes } : {}),
      })
      .select("id, request_type, status, requested_at")
      .single();
    if (error || !created) {
      throw new Error("Não foi possível registrar a solicitação LGPD.");
    }
    return created;
  });
