import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  fetchGoogleCalendarConnection, 
  upsertGoogleCalendarConnection, 
  disconnectGoogleCalendar 
} from "@/lib/google-calendar-api";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { 
  Calendar as CalendarIcon, 
  RefreshCw, 
  Unlink, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  ExternalLink
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { startGoogleCalendarOAuth, getGoogleCalendarOAuthStatus } from "@/lib/google-oauth.functions";

export function GoogleCalendarIntegration() {
  const queryClient = useQueryClient();
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const startOAuth = useServerFn(startGoogleCalendarOAuth);
  const getOAuthStatus = useServerFn(getGoogleCalendarOAuthStatus);
  const { data: oauthStatus } = useQuery({
    queryKey: ["google-calendar-oauth-status"],
    queryFn: () => getOAuthStatus(),
    staleTime: 60_000,
  });
  const authorizeMutation = useMutation({
    mutationFn: () => startOAuth(),
    onSuccess: ({ url }) => { window.location.href = url; },
    onError: () => toast.error("Não foi possível abrir a autorização do Google."),
  });
  const { data: connection, isLoading } = useQuery({
    queryKey: ["google-calendar-connection"],
    queryFn: fetchGoogleCalendarConnection,
  });

  const updateMutation = useMutation({
    mutationFn: upsertGoogleCalendarConnection,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["google-calendar-connection"] });
      toast.success("Configurações atualizadas com sucesso!");
    },
    onError: () => {
      toast.error("Erro ao atualizar configurações.");
    }
  });

  const disconnectMutation = useMutation({
    mutationFn: disconnectGoogleCalendar,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["google-calendar-connection"] });
      toast.success("Integração desconectada.");
    },
  });

  const COMPANY_GOOGLE_ACCOUNT = "relacionamentokasa@gmail.com";

  const handleConnect = async () => {
    setIsConnecting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Sessão expirada. Entre novamente no Kasa Hub.");
      const response = await fetch("/api/integrations/google-calendar/authorize", {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!response.ok) throw new Error(await response.text());
      window.location.assign(response.url);
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Erro ao iniciar autorização Google.");
      setIsConnecting(false);
    }
  };

  const handleSyncNow = async () => {
    setIsSyncing(true);
    const syncToast = toast.info("Sincronização iniciada...", { duration: 10000 });
    try {
      console.log("Chamando edge function de sincronização...");
      const { data, error } = await supabase.functions.invoke("google-calendar-sync", {
        body: { action: "sync-all" }
      });
      
      if (error) {
        console.error("Erro invoke:", error);
        throw error;
      }
      
      if (data?.error) {
        console.error("Erro retornado pela função:", data.error);
        throw new Error(data.error);
      }
      
      await queryClient.invalidateQueries({ queryKey: ["google-calendar-connection"] });
      toast.dismiss(syncToast);
      toast.success(`Sincronização concluída! ${data?.count || 0} eventos processados.`);
    } catch (error: any) {
      console.error("Erro na sincronização:", error);
      toast.dismiss(syncToast);
      toast.error(`Erro ao sincronizar: ${error.message || 'Verifique sua conexão'}`);
    } finally {
      setIsSyncing(false);
    }
  };


  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between p-4 rounded-xl border border-border bg-background/40">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-full bg-primary/10 text-primary">
            <CalendarIcon className="size-6" />
          </div>
          <div>
            <h3 className="text-lg font-display">Google Calendar</h3>
            <p className="text-sm text-foreground/60">
              Sincronize compromissos, jobs e prazos com a agenda central da empresa.
              <span className="mt-1 block text-xs font-medium text-primary">relacionamentokasa@gmail.com</span>
              <span className="mt-1 block text-xs text-foreground/60">
                {oauthStatus?.connected
                  ? `Conexão própria da Kasa ativa${oauthStatus.email ? ` (${oauthStatus.email})` : ""}`
                  : "Usando a conexão padrão do Google"}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2"
                disabled={authorizeMutation.isPending}
                onClick={() => authorizeMutation.mutate()}
              >
                {authorizeMutation.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
                {oauthStatus?.connected ? "Reautorizar com a conta da Kasa" : "Autorizar com a conta da Kasa"}
              </Button>
            </p>
          </div>
        </div>
        
        {connection ? (
          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1.5 text-xs font-mono-kasa text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded">
                <CheckCircle2 className="size-3" /> Sincronização Ativa
              </span>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => disconnectMutation.mutate()}
                className="text-red-400 hover:text-red-300 hover:bg-red-500/10 border-red-500/20"
              >
                <Unlink className="size-4 mr-2" /> Desconectar
              </Button>
            </div>
          </div>
        ) : (
          <Button type="button" onClick={handleConnect} disabled={isConnecting}>
            {isConnecting ? <Loader2 className="mr-2 size-4 animate-spin" /> : <ExternalLink className="mr-2 size-4" />}
            Configurar agenda central
          </Button>
        )}
      </div>

      {connection && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4 p-6 rounded-xl border border-border bg-surface">
            <h4 className="font-display text-lg">Configurações de Sincronização</h4>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Sincronização Automática</Label>
                  <p className="text-xs text-foreground/50">Atualiza eventos em tempo real.</p>
                </div>
                <Switch 
                  checked={connection.is_sync_enabled} 
                  onCheckedChange={(val) => updateMutation.mutate({ is_sync_enabled: val })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Sincronização Bidirecional</Label>
                  <p className="text-xs text-foreground/50">Eventos do Google aparecem no KASA HUB.</p>
                </div>
                <Switch 
                  checked={connection.is_bidirectional} 
                  onCheckedChange={(val) => updateMutation.mutate({ is_bidirectional: val })}
                />
              </div>

              <div className="pt-4 border-t border-border">
                <Button 
                  variant="secondary" 
                  className="w-full" 
                  onClick={handleSyncNow}
                  disabled={isSyncing}

                >
                    {isSyncing ? (
                      <Loader2 className="size-4 mr-2 animate-spin" />
                    ) : (
                      <RefreshCw className="size-4 mr-2" />
                    )}
                    {isSyncing ? "Sincronizando..." : "Forçar Sincronização Agora"}

                </Button>
              </div>
            </div>
          </div>

          <div className="space-y-4 p-6 rounded-xl border border-border bg-surface">
            <h4 className="font-display text-lg">Informações da Conta</h4>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-foreground/60">Email:</span>
                <span className="font-mono-kasa">{connection.google_account_email}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-foreground/60">Calendário:</span>
                <span className="font-mono-kasa">{connection.selected_calendar_id === 'primary' ? 'Principal' : connection.selected_calendar_id}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-foreground/60">Última Pull:</span>
                <span className="font-mono-kasa text-xs">
                  {connection.last_pulled_at ? new Date(connection.last_pulled_at).toLocaleString() : 'Nunca'}
                </span>
              </div>
              
              <div className="mt-4 p-3 rounded bg-amber-500/10 border border-amber-500/20 flex gap-3">
                <AlertCircle className="size-5 text-amber-500 shrink-0" />
                <p className="text-[10px] text-amber-200/70 leading-relaxed">
                  Eventos marcados como "Privados" no Google Calendar não são importados por motivos de segurança e privacidade.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
