import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchClients, fetchDashboardJobs } from "@/lib/ops-api";
import { supabase } from "@/integrations/supabase/client";
import { SaudeNegocioSection } from "./SaudeNegocioSection";
import { OperationsChartsSection } from "./OperationsChartsSection";

export function ExecutiveDashboard() {
  const qc = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel("dashboard-realtime-simplified")
      .on("postgres_changes", { event: "*", schema: "public", table: "jobs" }, () => {
        qc.invalidateQueries({ queryKey: ["jobs"] });
        qc.invalidateQueries({ queryKey: ["dashboard-jobs"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "clients" }, () => {
        qc.invalidateQueries({ queryKey: ["clients"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "projects" }, () => {
        qc.invalidateQueries({ queryKey: ["projects"] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc]);

  const { data: clients = [] } = useQuery({
    queryKey: ["clients"],
    queryFn: fetchClients,
    staleTime: 60_000,
  });
  const { data: jobs = [] } = useQuery({
    queryKey: ["dashboard-jobs"],
    queryFn: fetchDashboardJobs,
    staleTime: 60_000,
  });

  return (
    <div className="space-y-6 lg:space-y-8">
      <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h2 className="font-display text-lg lg:text-xl font-bold tracking-tight">Indicadores Estratégicos</h2>
          <p className="text-xs text-muted-foreground truncate">Pulso financeiro e performance operacional consolidada.</p>
        </div>
      </header>

      <SaudeNegocioSection />
      <OperationsChartsSection jobs={jobs} clients={clients} />
    </div>
  );
}
