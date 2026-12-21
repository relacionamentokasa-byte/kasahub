import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PricingParameters } from "@/lib/pricing/pricing-engine";

const fields = [
  ["fixedMonthlyCosts", "Custos fixos mensais (R$)"],
  ["variableMonthlyCosts", "Custos variáveis mensais (R$)"],
  ["teamMembers", "Membros da equipe"],
  ["productiveHoursPerMember", "Horas produtivas por membro / mês"],
  ["internalHourlyCost", "Custo interno por hora (R$)"],
  ["taxPercent", "Impostos (%)"],
  ["commissionPercent", "Comissão (%)"],
  ["maxDiscountPercent", "Desconto máximo (%)"],
] as const;

export interface MonthlyPricingFieldsProps {
  form: PricingParameters;
  disabled: boolean;
  onChange: <K extends keyof PricingParameters>(key: K, value: PricingParameters[K]) => void;
}

export function MonthlyPricingFields({ form, disabled, onChange }: MonthlyPricingFieldsProps) {
  return (
    <section className="space-y-4 rounded-lg border border-border/60 bg-card p-4">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Custos mensais e condições comerciais</h3>
        <p className="mt-1 text-xs text-muted-foreground">Configure os custos, a capacidade da equipe e os percentuais comerciais.</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map(([key, label]) => (
          <div key={key} className="space-y-1">
            <Label htmlFor={`pricing-${key}`} className="text-xs">{label}</Label>
            <Input id={`pricing-${key}`} disabled={disabled} type="number" min="0"
              max={key.endsWith("Percent") ? 100 : undefined} step="0.01"
              value={form[key]} onChange={(event) => onChange(key, Number(event.target.value))}
              className="h-8 text-xs" />
          </div>
        ))}
      </div>
    </section>
  );
}