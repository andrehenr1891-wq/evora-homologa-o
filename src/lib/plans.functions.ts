import { createServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";

export const listPublicPlans = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await supabase
    .from("plans")
    .select("*")
    .eq("active", true)
    .order("sort_order", { ascending: true });

  if (error) throw new Error("Não foi possível carregar os planos.");
  return data ?? [];
});
