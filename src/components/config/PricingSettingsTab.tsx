import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calculator, Loader2, RotateCcw, Save, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  DEFAULT_PRICING_PARAMETERS,
  type PricingParameters,
} from "@/lib/pricing/pricing-engine";
import {
  fetchAnnualAverageRevenue,
  fetchPricingParameters,
  fetchRecurringFixedCosts,
  savePricingParameters,
  validatePricingParameters,
} from "@/lib/pricing/pricing-api";

const numberValue = (value: string) => Number(value) || 0;

export function PricingSettingsTab({ canEdit }: { canEdit: boolean }) {
  const qc = useQueryClient();
  const [referenceMonth, setReferenceMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const referenceYear = new Date().getFullYear();
  const annualAverageRevenue = useQuery({
    queryKey: ["pricing-annual-average-revenue", referenceYear],
    queryFn: () => fetchAnnualAverageRevenue(referenceYear),
  });
  const recurringCosts = useQuery({
    queryKey: ["pricing-recurring-costs", referenceMonth],
    queryFn: () => fetchRecurringFixedCosts(referenceMonth),
    enabled: /^\d{4}-(0[1-9]|1[0-2])$/.test(referenceMonth),
  });
  const { data: loaded, isLoading } = useQuery({
    queryKey: ["pricing-parameters"],
    queryFn: fetchPricingParameters,
  });
  const [form, setForm] = useState<PricingParameters>(DEFAULT_PRICING_PARAMETERS);

  useEffect(() => {
    if (loaded) setForm(loaded);
  }, [loaded]);

  const mutation = useMutation({
    mutationFn: async () => {
      const errors = validatePricingParameters(form);
      if (errors.length) throw new Error(errors.join(" "));
      return savePricingParameters(form);
    },
    onSuccess: (saved) => {
      setForm(saved);
      qc.setQueryData(["pricing-parameters"], saved);
      toast.success("Parâmetros de precificação salvos.");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const set = <K extends keyof PricingParameters>(key: K, value: PricingParameters[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  if (isLoading) return <div className="text-sm text-muted-foreground">Carregando parâmetros...</div>;

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-border/60 bg-card p-4 flex items-start gap-3">
        <Calculator className="size-5 text-primary mt-0.5" />
        <div>
          <p className="text-sm font-semibold">Parâmetros de Precificação</p>
          <p className="text-xs text-muted-foreground mt-1">
            Estes valores alimentam o simulador das propostas. Alterações afetam apenas novos cálculos; cada item salvo mantém seu snapshot histórico.
          </p>
        </div>
      </div>

      {!canEdit && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-700 flex items-center gap-2">
          <ShieldCheck className="size-4" /> Somente Administradores e CEOs podem alterar estes parâmetros.
        </div>
      )}

      <section className="rounded-lg border border-border/60 bg-card p-4 space-y-4">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Custos e premissas financeiras</h3>
          <p className="text-[11px] text-muted-foreground mt-1">Use os valores reais da operação. Impostos e taxas são premissas configuráveis e devem ser validados com a contabilidade.</p>
        </div>
        <div className="rounded-md border border-border/60 p-3 space-y-2">
          <Label htmlFor="pricing-cost-month" className="text-xs">Despesas recorrentes do financeiro — mês de vencimento</Label>
          <div className="flex flex-wrap items-center gap-3">
            <Input id="pricing-cost-month" type="month" value={referenceMonth} onChange={(event) => setReferenceMonth(event.target.value)} className="h-8 w-44 text-xs" />
            {recurringCosts.isFetching ? <span className="text-xs">Consultando financeiro...</span> : recurringCosts.isError ? (
              <span role="alert" className="text-xs text-destructive">Não foi possível consultar as despesas. <button type="button" className="underline" onClick={() => recurringCosts.refetch()}>Tentar novamente</button></span>
            ) : recurringCosts.data !== undefined && (
              <span className="text-xs">Total: {recurringCosts.data.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</span>
            )}
            <Button type="button" variant="outline" size="sm" disabled={!canEdit || recurringCosts.isFetching || recurringCosts.isError || recurringCosts.data === undefined || !referenceMonth} onClick={() => set("fixedMonthlyCosts", recurringCosts.data!)}>Usar nos custos fixos</Button>
          </div>
          <p className="text-[11px] text-muted-foreground">Considera despesas recorrentes operacionais do mês, sem canceladas, investimentos, distribuições ou pró-labore. O valor só será gravado ao salvar os parâmetros; não há sincronização automática.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {([
            ["baseRevenue", "Faturamento base (R$)"],
            ["totalProLabore", "Pró-labore total (R$)"],
            ["fixedMonthlyCosts", "Custos fixos mensais (R$)"],
            ["variableMonthlyCosts", "Custos variáveis mensais (R$)"],
            ["internalHourlyCost", "Custo interno por hora (R$)"],
            ["taxPercent", "Impostos/taxas (%)"],
            ["commissionPercent", "Comissão (%)"],
            ["profitPercent", "Margem desejada (%)"],
            ["maxDiscountPercent", "Desconto máximo (%)"],
          ] as const).map(([key, label]) => (
            <div key={key} className="space-y-1">
              <Label className="text-xs">{label}</Label>
              <Input disabled={!canEdit} type="number" min="0" step="0.01" value={form[key] as number} onChange={(event) => set(key, numberValue(event.target.value) as PricingParameters[typeof key])} className="h-8 text-xs" />
              {key === "baseRevenue" && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-muted-foreground">Média mensal de receitas pagas em {referenceYear}</span>
                  <Button type="button" variant="link" size="sm" className="h-auto p-0 text-[10px]" disabled={!canEdit || annualAverageRevenue.isFetching || annualAverageRevenue.isError || annualAverageRevenue.data === undefined} onClick={() => set("baseRevenue", annualAverageRevenue.data!)}>
                    {annualAverageRevenue.isFetching ? "Calculando..." : "Usar média do ano"}
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-border/60 bg-card p-4 space-y-4">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Equipe e capacidade produtiva</h3>
          <p className="text-[11px] text-muted-foreground mt-1">Esses valores ajudam a estimar a capacidade disponível e o custo de cada hora produtiva.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {([
            ["teamMembers", "Pessoas na equipe"],
            ["workdayHours", "Horas por dia de trabalho"],
            ["referenceWorkdays", "Dias de referência por mês"],
            ["productiveTimePercent", "Tempo produtivo (%)"],
            ["productiveHoursPerMember", "Horas produtivas por pessoa"],
          ] as const).map(([key, label]) => (
            <div key={key} className="space-y-1">
              <Label className="text-xs">{label}</Label>
              <Input disabled={!canEdit} type="number" min="0" step="0.01" value={form[key] as number} onChange={(event) => set(key, numberValue(event.target.value) as PricingParameters[typeof key])} className="h-8 text-xs" />
            </div>
          ))}
        </div>
        <div className="rounded-md bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
          Capacidade produtiva mensal calculada: <strong className="text-foreground">{(form.teamMembers * form.workdayHours * form.referenceWorkdays * form.productiveTimePercent / 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} horas</strong>
        </div>
      </section>

      {canEdit && (
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => setForm(DEFAULT_PRICING_PARAMETERS)} className="gap-1.5">
            <RotateCcw className="size-3.5" /> Restaurar padrão
          </Button>
          <Button type="button" size="sm" onClick={() => mutation.mutate()} disabled={mutation.isPending} className="gap-1.5">
            {mutation.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} Salvar parâmetros
          </Button>
        </div>
      )}
    </div>
  );
}
