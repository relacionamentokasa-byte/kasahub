import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * Uma única validação de sessão compartilhada por perfil, permissões e avisos.
 * O TanStack Query deduplica chamadas simultâneas feitas pelos componentes.
 */
export const currentUserQueryOptions = queryOptions({
  queryKey: ["auth-user"],
  queryFn: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    return data;
  },
  staleTime: 5 * 60_000,
});

export function useCurrentUser() {
  return useQuery(currentUserQueryOptions);
}
