import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createOrganizationSchema, renameOrganizationSchema } from "@/modules/identity/schemas";

export const listOrganizations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: organizations, error } = await context.supabase
      .from("organizations")
      .select("id,name")
      .order("name")
      .order("id");
    if (error) throw new Error("Não foi possível carregar as organizações.");
    const { data: roles, error: roleError } = await context.supabase
      .from("user_roles")
      .select("organization_id,role")
      .eq("user_id", context.userId);
    if (roleError) throw new Error("Não foi possível conferir as permissões.");
    return (organizations ?? []).map((org) => ({
      ...org,
      canManage: (roles ?? []).some(
        (role) => role.organization_id === org.id && ["owner", "administrator"].includes(role.role),
      ),
    }));
  });

export const createOrganization = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createOrganizationSchema)
  .handler(async ({ context, data }) => {
    const { data: id, error } = await context.supabase.rpc("create_organization", {
      org_name: data.name,
    });
    if (error || !id) throw new Error("Não foi possível criar a organização.");
    return { id };
  });

export const renameOrganization = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(renameOrganizationSchema)
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.rpc("rename_organization", {
      org: data.id,
      org_name: data.name,
    });
    if (error) throw new Error("Não foi possível alterar a organização. Confira sua permissão.");
    return { ok: true };
  });
