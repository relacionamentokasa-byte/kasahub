import { createFileRoute } from "@tanstack/react-router";
import { completeGoogleOAuth } from "@/lib/google-oauth.server";

function page(title: string, msg: string, status = 200) {
  const html = `<!doctype html><meta charset="utf-8"><title>${title}</title>
<body style="font-family:system-ui;display:grid;place-items:center;height:100vh;margin:0;background:#f8fafc">
<div style="text-align:center;max-width:420px"><h2>${title}</h2><p>${msg}</p>
<a href="/config">Voltar ao KASA HUB</a></div></body>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

export const Route = createFileRoute("/api/integrations/google-calendar/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const code = url.searchParams.get("code");
        const state = url.searchParams.get("state");
        if (url.searchParams.get("error")) return page("Autorização cancelada", "Nada foi alterado.", 400);
        if (!code || !state) return page("Link inválido", "Tente conectar novamente.", 400);
        try {
          const email = await completeGoogleOAuth(code, state);
          return page("Agenda conectada", `A agenda central${email ? ` (${email})` : ""} agora usa a conexão própria da Kasa.`);
        } catch (e) {
          return page("Não foi possível conectar", e instanceof Error ? e.message : "Erro desconhecido", 400);
        }
      },
    },
  },
});
