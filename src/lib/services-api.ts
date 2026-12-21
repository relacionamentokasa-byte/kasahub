import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Service = Database["public"]["Tables"]["services"]["Row"];

export async function fetchServices(opts?: { onlyActive?: boolean }): Promise<Service[]> {
  let q = supabase.from("services").select("*").order("order_index").order("name");
  if (opts?.onlyActive) q = q.eq("is_active", true).is("archived_at", null);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export async function createService(input: {
  name: string;
  category?: string | null;
  description?: string | null;
  is_active?: boolean;
  default_scope?: string[];
  checklist_items?: any[];
  estimated_hours?: number;
  standard_direct_cost?: number;
  current_practiced_price?: number;
  minimum_price?: number;
  recommended_price?: number;
  service_type?: "team" | "third_party" | "mixed" | "monthly";
  billing_recurrence?: "one_time" | "monthly";
  price_origin?: "workbook" | "automatic" | "manual" | "import";
}) {
  const { data, error } = await supabase.from("services").insert(input).select().single();
  if (error) throw error;
  return data;
}

export type ServicePriceHistory = Database["public"]["Tables"]["service_price_history"]["Row"];

type PriceType = "practiced" | "minimum" | "recommended";
type PriceOrigin = "workbook" | "automatic" | "manual" | "import";

const PRICE_FIELDS: Array<{ type: PriceType; field: keyof Service }> = [
  { type: "practiced", field: "current_practiced_price" },
  { type: "minimum", field: "minimum_price" },
  { type: "recommended", field: "recommended_price" },
];

export async function fetchServicePriceHistory(serviceId: string): Promise<ServicePriceHistory[]> {
  const { data, error } = await supabase
    .from("service_price_history")
    .select("*")
    .eq("service_id", serviceId)
    .order("changed_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function recordServicePriceHistory(
  serviceId: string,
  entries: Array<{ priceType: PriceType; price: number; origin: PriceOrigin }>,
) {
  if (entries.length === 0) return [];
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("service_price_history")
    .insert(
      entries.map((entry) => ({
        service_id: serviceId,
        price_type: entry.priceType,
        price: entry.price,
        origin: entry.origin,
        changed_by: userData.user?.id ?? null,
      })),
    )
    .select();
  if (error) throw error;
  return data ?? [];
}

export async function updateService(
  id: string,
  patch: Partial<Database["public"]["Tables"]["services"]["Update"]>,
) {
  const { data: previous, error: previousError } = await supabase
    .from("services")
    .select("*")
    .eq("id", id)
    .single();
  if (previousError) throw previousError;

  const { data, error } = await supabase
    .from("services")
    .update(patch)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;

  const origin = (patch.price_origin ?? data.price_origin) as PriceOrigin;
  const changedEntries = PRICE_FIELDS.flatMap(({ type, field }) => {
    if (!(field in patch) || previous[field] === data[field]) return [];
    return [{ priceType: type, price: Number(data[field] ?? 0), origin }];
  });
  await recordServicePriceHistory(id, changedEntries);
  return data;
}

export async function archiveService(id: string, archive: boolean) {
  return updateService(id, {
    archived_at: archive ? new Date().toISOString() : null,
    is_active: !archive,
  });
}

export async function deleteService(id: string) {
  const { error } = await supabase.from("services").delete().eq("id", id);
  if (error) throw error;
}
