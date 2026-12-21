import { useMemo } from "react";
import type { Service } from "@/lib/services-api";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  calculatePricing,
  createPricingSnapshot,
  type PricingInput,
  type PricingParameters,
  type PricingResult,
  type PricingServiceType,
} from "@/lib/pricing/pricing-engine";

export type PricingLine = PricingInput & {
  id: string;
  title: string;
  serviceId?: string;
  estimatedHours?: number;
  standardDirectCost?: number;
  thirdPartyCost?: number;
  travelCost?: number;
  externalProductionCost?: number;
  mealsCost?: number;
  otherDirectCost?: number;
  recommendedPrice?: number;
  recurrence: "monthly" | "one_time";
};

interface Props {
  parameters: PricingParameters;
  lines: PricingLine[];
  services?: Service[];
  onChange: (lines: PricingLine[]) => void;
  readOnly?: boolean;
}

const money = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const SERVICE_LABELS: Record<PricingServiceType, string> = {
  team: "Só equipe",
  third_party: "Só terceiro",
  mixed: "Equipe + terceiro",
  monthly: "Cliente mensal",
};

function emptyLine(): PricingLine {
  return {
    id: crypto.randomUUID(),
    title: "Novo serviço",
    serviceType: "team",
    quantity: 1,
    discountPercent: 0,
    thirdPartyCost: 0,
    salePrice: 0,
    recurrence: "one_time",
  };
}

function getResult(line: PricingLine, parameters: PricingParameters): PricingResult {
  return calculatePricing(line, parameters);
}

export function ProposalPricingSimulator({ parameters, lines, services = [], onChange, readOnly = false }: Props) {
  const results = useMemo(() => lines.map((line) => getResult(line, parameters)), [lines, parameters]);
  const totals = useMemo(() => ({
    floor: results.reduce((sum, result, index) => sum + result.floorPrice * Math.max(Number(lines[index].quantity || 1), 1), 0),
    sale: results.reduce((sum, result, index) => sum + result.salePrice * Math.max(Number(lines[index].quantity || 1), 1), 0),
    surplus: results.reduce((sum, result, index) => sum + result.surplus * Math.max(Number(lines[index].quantity || 1), 1), 0),
    scenarios: results[0]?.scenarios.map((scenario, scenarioIndex) => ({
      ...scenario,
      price: results.reduce((sum, result, index) => sum + result.scenarios[scenarioIndex].price * Math.max(Number(lines[index].quantity || 1), 1), 0),
      profit: results.reduce((sum, result, index) => sum + result.scenarios[scenarioIndex].profit * Math.max(Number(lines[index].quantity || 1), 1), 0),
    })) ?? [],
  }), [results, lines]);
  const hasBelowFloor = results.some((result) => result.isBelowFloor || result.exceedsMaximumDiscount);

  const patchLine = (id: string, patch: Partial<PricingLine>) => {
    onChange(lines.map((line) => line.id === id ? { ...line, ...patch } : line));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end gap-3">
        {!readOnly && (
          <Button type="button" variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={() => onChange([...lines, emptyLine()])}>
            <Plus className="size-3.5" /> Adicionar serviço
          </Button>
        )}
      </div>

      {lines.length === 0 && (
        <div className="border border-dashed border-border rounded-lg p-6 text-center text-xs text-muted-foreground">
          Adicione o primeiro serviço para calcular o piso da proposta.
        </div>
      )}

      {lines.map((line, index) => {
        const result = results[index];
        return (
          <div key={line.id} className={cn("rounded-lg border p-3 space-y-3", result.isBelowFloor ? "border-destructive/50 bg-destructive/5" : "border-border/60 bg-muted/10")}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 space-y-1">
                <Label className="text-[10px] uppercase text-muted-foreground">Serviço {index + 1}</Label>
                {services.length > 0 ? (
                  <Select
                    disabled={readOnly}
                    value={line.serviceId || "custom"}
                    onValueChange={(value) => {
                      if (value === "custom") {
                        patchLine(line.id, { serviceId: undefined });
                        return;
                      }
                      const service = services.find((item) => item.id === value);
                      if (!service) return;
                      patchLine(line.id, {
                        serviceId: service.id,
                        title: service.name,
                        estimatedHours: Number(service.estimated_hours || 0),
                        standardDirectCost: Number(service.standard_direct_cost || 0),
                        recommendedPrice: Number(service.recommended_price || 0),
                        serviceType: (service.service_type || "team") as PricingServiceType,
                        recurrence: (service.billing_recurrence || "one_time") as "monthly" | "one_time",
                        thirdPartyCost: 0,
                        salePrice: Number(service.current_practiced_price || service.recommended_price || 0),
                      });
                    }}
                  >
                    <SelectTrigger className="h-8 text-xs bg-card"><SelectValue placeholder="Selecione um serviço" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="custom" className="text-xs">Serviço personalizado</SelectItem>
                      {services.map((service) => (
                        <SelectItem key={service.id} value={service.id} className="text-xs">{service.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input disabled={readOnly} value={line.title} onChange={(event) => patchLine(line.id, { title: event.target.value })} className="h-8 text-xs bg-card" />
                )}
              </div>
              {!readOnly && (
                <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => onChange(lines.filter((item) => item.id !== line.id))}>
                  <Trash2 className="size-3.5" />
                </Button>
              )}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">Tipo</Label>
                <Select disabled={readOnly} value={line.serviceType} onValueChange={(value: PricingServiceType) => patchLine(line.id, { serviceType: value })}>
                  <SelectTrigger className="h-8 text-xs bg-card"><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(SERVICE_LABELS).map(([value, label]) => <SelectItem key={value} value={value} className="text-xs">{label}</SelectItem>)}</SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">Horas estimadas</Label>
                <Input
                  disabled={readOnly}
                  type="number"
                  min="0"
                  step="0.25"
                  value={line.estimatedHours || ""}
                  onChange={(event) => patchLine(line.id, { estimatedHours: Math.max(Number(event.target.value) || 0, 0) })}
                  className="h-8 text-xs bg-card"
                />
              </div>

              <div className="col-span-2 md:col-span-4 space-y-1">
                <Label className="text-[10px] text-muted-foreground">Custos diretos adicionais</Label>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                  {([
                    ["thirdPartyCost", "Terceiros"],
                    ["travelCost", "Deslocamento"],
                    ["externalProductionCost", "Produção externa"],
                    ["mealsCost", "Alimentação"],
                    ["otherDirectCost", "Outros"],
                  ] as const).map(([field, label]) => (
                    <Input
                      key={field}
                      disabled={readOnly}
                      aria-label={label}
                      placeholder={label}
                      type="number"
                      min="0"
                      step="0.01"
                      value={line[field] || ""}
                      onChange={(event) => patchLine(line.id, { [field]: Number(event.target.value) || 0 })}
                      className="h-8 text-xs bg-card"
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">Desconto (%)</Label>
                <Input disabled={readOnly} type="number" min="0" max="100" step="0.1" value={line.discountPercent ?? 0} onChange={(event) => patchLine(line.id, { discountPercent: Math.min(Math.max(Number(event.target.value) || 0, 0), 100) })} className={cn("h-8 text-xs bg-card", result.exceedsMaximumDiscount && "border-destructive")} />
              </div>

              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">Preço unitário</Label>
                <Input disabled={readOnly} type="number" min="0" step="0.01" value={line.salePrice || ""} onChange={(event) => patchLine(line.id, { salePrice: Number(event.target.value) || 0, discountPercent: undefined })} className={cn("h-8 text-xs bg-card", result.isBelowFloor && "border-destructive")} />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="text-muted-foreground">Mínimo: <strong className="text-foreground">{money(result.floorPrice)}</strong></span>
              <span className="text-muted-foreground">Recomendado: <strong className="text-foreground">{money(result.derived.recommendedPrice)}</strong></span>
              <span className={cn(result.isBelowFloor ? "text-destructive" : "text-emerald-700")}>Sobra: <strong>{money(result.surplus)} ({result.surplusPercent.toLocaleString("pt-BR")}%)</strong></span>
            </div>

            <div className="space-y-1.5 rounded-md border border-border/50 bg-card/70 p-2.5">
              <p className="text-[10px] font-semibold text-muted-foreground">Comparação de cenários</p>
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-2">
                {result.scenarios.map((scenario) => (
                  <div key={scenario.label} className="rounded border border-border/50 bg-muted/20 px-2 py-1.5 text-[10px]">
                    <p className="truncate text-muted-foreground" title={scenario.label}>{scenario.label}</p>
                    <p className="mt-0.5 text-xs font-semibold text-foreground">{money(scenario.price)}</p>
                    <p className={cn("mt-0.5", scenario.profit < 0 ? "text-destructive" : "text-emerald-700")}>
                      Lucro {money(scenario.profit)} · {scenario.marginPercent.toLocaleString("pt-BR")}%
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {(line.estimatedHours || line.standardDirectCost) ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 rounded-md bg-muted/30 px-2.5 py-2 text-[11px]">
                <span className="text-muted-foreground">Horas: <strong className="text-foreground">{line.estimatedHours || 0}</strong></span>
                <span className="text-muted-foreground">Mão de obra: <strong className="text-foreground">{money(result.derived.laborCost)}</strong></span>
                <span className="text-muted-foreground">Custo direto: <strong className="text-foreground">{money(result.derived.directCost)}</strong></span>
                <span className="text-muted-foreground">Estrutura: <strong className="text-foreground">{money(result.derived.overheadCost)}</strong></span>
              </div>
            ) : null}

            {result.isBelowFloor && <p className="text-[11px] text-destructive flex items-center gap-1"><AlertTriangle className="size-3.5" /> Preço abaixo do mínimo operacional.</p>}
            {!result.isBelowFloor && result.isBelowRecommended && <p className="text-[11px] text-amber-700 flex items-center gap-1"><AlertTriangle className="size-3.5" /> Preço abaixo do recomendado ({result.derived.discountPercent.toLocaleString("pt-BR")}% de desconto).</p>}
            {result.exceedsMaximumDiscount && <p className="text-[11px] text-destructive flex items-center gap-1"><AlertTriangle className="size-3.5" /> Desconto acima do máximo configurado ({parameters.maxDiscountPercent.toLocaleString("pt-BR")}%).</p>}
          </div>
        );
      })}

      {lines.length > 0 && (
        <div className={cn("rounded-lg border p-3 grid grid-cols-3 gap-3 text-xs", hasBelowFloor ? "border-destructive/40 bg-destructive/5" : "border-border/60 bg-card")}>
          <div><span className="block text-muted-foreground">Piso total</span><strong>{money(totals.floor)}</strong></div>
          <div><span className="block text-muted-foreground">Venda total</span><strong>{money(totals.sale)}</strong></div>
          <div><span className="block text-muted-foreground">Sobra total</span><strong className={totals.surplus < 0 ? "text-destructive" : "text-emerald-700"}>{money(totals.surplus)}</strong></div>
        </div>
      )}
    </div>
  );
}

export function snapshotForLine(line: PricingLine, parameters: PricingParameters) {
  // Converte o snapshot em JSON puro, compatível com a coluna jsonb do banco.
  return JSON.parse(JSON.stringify(createPricingSnapshot(line, parameters)));
}
