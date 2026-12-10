import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { ExecutiveDashboard } from "@/components/dashboard/ExecutiveDashboard";
import { CommercialCommandBanner } from "@/components/dashboard/CommercialCommandBanner";
import { InstallPromoCard } from "@/components/pwa/InstallPromoCard";
import { checkDailyNotifications } from "@/lib/notifications-cron";
import { ErrorBoundary } from "@/components/ErrorBoundary";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard Executiva — KASA HUB" },
      { name: "description", content: "Painel de comando da agência." },
      { property: "og:title", content: "Dashboard Executiva — KASA HUB" },
      { property: "og:description", content: "Painel de comando da agência." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  useEffect(() => {
    checkDailyNotifications();
  }, []);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 lg:space-y-8 w-full mx-auto animate-reveal">
      <header className="border-b border-border/80 pb-4 sm:pb-6">
        <div>
          <span className="text-primary text-[10px] font-mono-kasa uppercase tracking-widest font-semibold">
            KASA Marketing Consultoria
          </span>
          <h1 className="font-display text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight mt-0.5">
            Esta é uma solicitação de implementação de código. Aplique a instrução abaixo gerando os arquivos, componentes, lógica e estilos necessários: Quero preparar o Kasa Hub para uma integração com um assistente financeiro de IA (ChatGPT).

Antes de fazer qualquer alteração, analise a arquitetura atual do projeto e responda:

1. O projeto utiliza Supabase, Lovable Cloud ou outro backend?
2. Quais tabelas armazenam receitas, despesas, contas a pagar, contas a receber, contratos e movimentações financeiras?
3. Como funciona atualmente a autenticação e o controle de permissões?
4. Existe alguma API ou função que permita consultar esses dados externamente?
5. Quais informações financeiras estão disponíveis e quais ainda não são registradas?

Não altere nada ainda. Quero apenas um diagnóstico técnico da estrutura existente e uma proposta de integração por API com acesso exclusivamente de leitura.
          </h1>
          <p className="text-foreground/60 text-xs mt-0.5">Acompanhe a operação, entregas da equipe e o pulso financeiro.</p>
        </div>
      </header>

      {/* Banner de Comando Comercial dos Sócios */}
      <ErrorBoundary>
        <CommercialCommandBanner />
      </ErrorBoundary>

      <InstallPromoCard />

      {/* Dashboard Executiva Integrada */}
      <ErrorBoundary>
        <ExecutiveDashboard />
      </ErrorBoundary>

      <footer className="pt-12 border-t border-border flex justify-between items-center text-[10px] font-mono-kasa text-foreground/30 uppercase tracking-widest">
        <span>KASA Marketing Consultoria</span>
        <span>KASA HUB v2.0</span>
      </footer>
    </div>
  );
}
