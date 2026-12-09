import { supabase } from "@/integrations/supabase/client";

export const MODULES = [
  { id: "dashboard", label: "Dashboard" },
  { id: "crm", label: "CRM" },
  { id: "clientes", label: "Clientes" },
  { id: "propostas", label: "Propostas" },
  { id: "projetos", label: "Projetos" },
  { id: "jobs", label: "Jobs" },
  { id: "financeiro", label: "Financeiro" },
  { id: "relatorios", label: "Relatórios" },
  { id: "config", label: "Configurações" },
  { id: "parceiros", label: "Parceiros" },
] as const;

export const ACTIONS = [
  { id: "view", label: "Visualizar" },
  { id: "create", label: "Criar" },
  { id: "edit", label: "Editar" },
  { id: "delete", label: "Excluir" },
  { id: "export", label: "Exportar" },
  { id: "approve", label: "Aprovar" },
] as const;

export type ModuleId = (typeof MODULES)[number]["id"];
export type ActionId = (typeof ACTIONS)[number]["id"];
export type PermissionMap = Partial<Record<ModuleId, Partial<Record<ActionId, boolean>>>>;

export type CustomRole = {
  id: string;
  name: string;
  description: string | null;
  is_system: boolean;
  permissions: PermissionMap;
  created_at: string;
  updated_at: string;
};

export async function fetchCustomRoles(): Promise<CustomRole[]> {
  const { data, error } = await supabase
    .from("custom_roles")
    .select("*")
    .order("is_system", { ascending: false })
    .order("name");
  if (error) throw error;
  return (data ?? []) as unknown as CustomRole[];
}

export async function upsertCustomRole(
  role: Partial<CustomRole> & { name: string; permissions: PermissionMap }
): Promise<CustomRole> {
  if (role.id) {
    const { data, error } = await supabase
      .from("custom_roles")
      .update({
        name: role.name,
        description: role.description,
        permissions: role.permissions,
      })
      .eq("id", role.id)
      .select()
      .single();
    if (error) throw error;
    return data as unknown as CustomRole;
  }
  const { data, error } = await supabase
    .from("custom_roles")
    .insert({
      name: role.name,
      description: role.description ?? null,
      permissions: role.permissions,
      is_system: false,
    })
    .select()
    .single();
  if (error) throw error;
  return data as unknown as CustomRole;
}

export async function deleteCustomRole(id: string): Promise<void> {
  const { error } = await supabase.from("custom_roles").delete().eq("id", id);
  if (error) throw error;
}

export async function assignProfileRole(profileId: string, customRoleId: string | null): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ custom_role_id: customRoleId })
    .eq("id", profileId);
  if (error) throw error;
}

export type ProfileWithRole = {
  id: string;
  display_name: string | null;
  full_name: string | null;
  avatar_url: string | null;
  custom_role_id: string | null;
  custom_roles?: {
    name: string;
    permissions: PermissionMap;
  };
};

export async function fetchProfilesWithRoles(): Promise<ProfileWithRole[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name, full_name, avatar_url, custom_role_id")
    .order("display_name");
  if (error) throw error;
  return (data ?? []) as ProfileWithRole[];
}

export async function fetchMyPermissions(userId?: string): Promise<PermissionMap> {
  try {
    const resolvedUserId = userId ?? (await supabase.auth.getUser()).data.user?.id;
    if (!resolvedUserId) return {};

    // Simplificamos ao máximo para evitar join que pode falhar
    const { data, error } = await supabase
      .from("profiles")
      .select("custom_role_id")
      .eq("id", resolvedUserId)
      .maybeSingle();
      
    if (error || !data?.custom_role_id) return {};

    // Buscamos as permissões em uma query separada
    const { data: roleData, error: roleError } = await supabase
      .from("custom_roles")
      .select("name, permissions")
      .eq("id", data.custom_role_id)
      .maybeSingle();

    if (roleError || !roleData) return {};

    // Administrador sempre tem tudo
    if (roleData.name === 'Administrador') {
      const allPerms: any = {};
      MODULES.forEach(m => {
        allPerms[m.id] = { view: true, create: true, edit: true, delete: true, export: true, approve: true };
      });
      return allPerms;
    }

    return (roleData.permissions as unknown as PermissionMap) ?? {};
  } catch (e) {
    console.error("Error fetching permissions:", e);
    return {};
  }
}

export function canAccess(perms: PermissionMap, module: ModuleId, action: ActionId = "view"): boolean {
  return Boolean(perms[module]?.[action]);
}
