export const WORKBOOK_SERVICE_NAMES = [
  "Folder",
  "Arte de camiseta",
  "Outdoor",
  "Rótulo e cartucho",
  "Fachada",
  "Apresentação comercial",
  "Catálogo",
  "Identidade visual",
  "Kasa Beauty – Essencial",
  "Kasa Beauty – Expansão",
  "Plano Presença Digital (mensal)",
  "Plano Posicionamento Digital (mensal)",
  "Plano Autoridade de Marca (mensal)",
  "Gestão Completa de Marketing (mensal)",
  "Gestão de Tráfego Pago (mensal)",
  "Campanha de Lançamento",
] as const;

const workbookServiceNameSet: ReadonlySet<string> = new Set(WORKBOOK_SERVICE_NAMES);

export function isWorkbookServiceName(name: string): boolean {
  return workbookServiceNameSet.has(name);
}
