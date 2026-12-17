import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Account } from "@/lib/roles";

/* La cuenta que ha iniciado sesión y si es la del administrador (según la tabla de roles, nunca según el navegador). */
export async function fetchAccount(): Promise<Account> {
  try {
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (!user) return null;
    const { data: role } = await supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle();
    return { email: user.email ?? "", admin: !!role };
  } catch {
    return null; /* Supabase no configurado (p. ej. desarrollo local sin credenciales) */
  }
}

export const accountQuery = queryOptions({ queryKey: ["account"], queryFn: fetchAccount });

export async function signOutAccount(qc: QueryClient) {
  await qc.cancelQueries();
  qc.removeQueries({ predicate: q => q.queryKey[0] !== "account" });
  qc.setQueryData(accountQuery.queryKey, null);
  await supabase.auth.signOut();
}
