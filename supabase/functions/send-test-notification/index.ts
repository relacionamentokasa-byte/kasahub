import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) throw new Error('No authorization header')

    const { data: { user }, error: userError } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''))
    if (userError || !user) throw new Error('Invalid token')

    const targetUserId = user.id

    const { data: prefs } = await supabase
      .from('notification_preferences')
      .select('*')
      .eq('user_id', targetUserId)
      .maybeSingle()

    const results = []

    const { error: internalError } = await supabase.from('notificacoes').insert({
      user_id: targetUserId,
      titulo: "Teste de Notificação KASA HUB",
      mensagem: "Este é um disparo de teste para validar seus canais de comunicação.",
      tipo: "info",
      categoria: "general"
    })

    if (internalError) {
      results.push({ channel: 'Sino (Interno)', status: 'failure', error: internalError.message })
    } else {
      results.push({ channel: 'Sino (Interno)', status: 'success' })
    }

    if (prefs?.email_enabled) {
      results.push({
        channel: 'E-mail',
        status: 'not_proven',
        error: 'Nenhum adaptador de entrega de e-mail está conectado a este diagnóstico',
      })
    } else {
      results.push({ channel: 'E-mail', status: 'skipped', error: 'Desativado nas preferências' })
    }

    if (prefs?.whatsapp_enabled) {
      results.push({
        channel: 'WhatsApp',
        status: 'not_proven',
        error: 'Nenhum adaptador de entrega do WhatsApp está conectado a este diagnóstico',
      })
    } else {
      results.push({ channel: 'WhatsApp', status: 'skipped', error: 'Desativado nas preferências' })
    }

    if (prefs?.push_enabled) {
      const { count: subscriptionCount, error: subscriptionError } = await supabase
        .from('push_subscriptions')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', targetUserId)

      if (subscriptionError) {
        results.push({ channel: 'Push Mobile', status: 'failure', error: subscriptionError.message })
      } else if (!subscriptionCount) {
        results.push({ channel: 'Push Mobile', status: 'failure', error: 'Nenhuma inscrição Web Push ativa' })
      } else {
        results.push({
          channel: 'Push Mobile',
          status: 'not_proven',
          error: 'A entrega real ocorre pelo dispatch Web Push; este diagnóstico não envia uma mensagem diretamente',
        })
      }
    } else {
      results.push({ channel: 'Push Mobile', status: 'skipped', error: 'Desativado nas preferências' })
    }

    for (const res of results) {
      if (res.status !== 'skipped') {
        const { error: logError } = await supabase.from('notification_logs').insert({
          user_id: targetUserId,
          channel: res.channel,
          status: res.status,
          error_message: res.error || null
        })

        if (logError) throw new Error(`Falha ao registrar diagnóstico: ${logError.message}`)
      }
    }

    return new Response(
      JSON.stringify({
        success: results.every((result) => result.status !== 'failure'),
        message: "Auditoria de teste concluída",
        results
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Erro desconhecido' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
