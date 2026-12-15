import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  console.log(`Sync function triggered: ${req.method}`);
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log("Initializing Supabase client...");
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) throw new Error('No authorization header')
    
    console.log("Getting user from token...");
    const { data: { user }, error: userError } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''))
    if (userError || !user) {
      console.error("User error:", userError);
      throw new Error('Invalid token');
    }
    console.log(`User authenticated: ${user.id}`);

    const body = await req.json()
    console.log("Request body:", JSON.stringify(body));
    const { action, eventData, googleEventId } = body

    const { data: connection, error: connectionError } = await supabase
      .from('google_calendar_connections')
      .select('id, google_account_email, selected_calendar_id, access_token, refresh_token, token_expires_at, is_sync_enabled')
      .eq('connection_scope', 'company')
      .eq('google_account_email', 'relacionamentokasa@gmail.com')
      .maybeSingle();
    if (connectionError) throw new Error(`Não foi possível ler a conexão da agenda central: ${connectionError.message}`);
    if (!connection) throw new Error('Agenda central não configurada. Conecte relacionamentokasa@gmail.com primeiro.');
    if (!connection.is_sync_enabled) throw new Error('A sincronização da agenda central está desativada.');

    let accessToken = connection.access_token;
    const tokenExpired = !accessToken || !connection.token_expires_at || new Date(connection.token_expires_at).getTime() < Date.now() + 60000;
    if (tokenExpired && connection.refresh_token) {
      const clientId = Deno.env.get('GOOGLE_CLIENT_ID');
      const clientSecret = Deno.env.get('GOOGLE_CLIENT_SECRET');
      if (!clientId || !clientSecret) throw new Error('OAuth Google incompleto: configure GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET nos secrets da Edge Function.');
      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: connection.refresh_token, grant_type: 'refresh_token' }),
      });
      const tokenData = await tokenResponse.json();
      if (!tokenResponse.ok || !tokenData.access_token) throw new Error(`Não foi possível renovar o token do Google: ${tokenData.error_description || tokenData.error || 'resposta inválida'}`);
      accessToken = tokenData.access_token;
      await supabase.from('google_calendar_connections').update({ access_token: accessToken, token_expires_at: new Date(Date.now() + Number(tokenData.expires_in || 3600) * 1000).toISOString() }).eq('id', connection.id);
    }
    if (!accessToken) throw new Error('Agenda ainda não autorizada. Use o botão Conectar com Google para autorizar relacionamentokasa@gmail.com.');

    const calendarId = encodeURIComponent(connection.selected_calendar_id || 'primary');
    const googleHeaders = { Authorization: `Bearer ${accessToken}` };
    let resultCount = 0; const calendarBase = `https://www.googleapis.com/calendar/v3/calendars/${calendarId}`;

    // 1. PULL: Google -> KASA
    if (action === "sync-all" || action === "pull") {
      console.log("Action: Pulling from Google...");
      const response = await fetch(`${calendarBase}/events?singleEvents=true&showDeleted=true`, {
        headers: googleHeaders,
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Google API Error: ${errorText}`);
        throw new Error(`Erro Google: ${errorText}`);
      }

      const googleData = await response.json();
      const googleEvents = googleData.items || [];
      console.log(`Found ${googleEvents.length} events in Google Calendar`);

      for (const gEvent of googleEvents) {
        if (gEvent.status === 'cancelled') continue;

        const startsAt = gEvent.start.dateTime || gEvent.start.date;
        const endsAt = gEvent.end.dateTime || gEvent.end.date;

        const { data: existing } = await supabase
          .from('calendar_events')
          .select('id')
          .eq('google_event_id', gEvent.id)
          .maybeSingle();

        const payload = {
          title: gEvent.summary || "(Sem título)",
          description: gEvent.description || null,
          starts_at: startsAt,
          ends_at: endsAt,
          google_event_id: gEvent.id,
          source: "google",
          created_by: user.id,
          kind: "meeting",
          all_day: !gEvent.start.dateTime
        };

        if (existing) {
          console.log(`Updating existing event: ${existing.id}`);
          const { error: updateError } = await supabase.from('calendar_events').update(payload).eq('id', existing.id);
          if (updateError) console.error("Update error:", updateError);
          else resultCount++;
        } else {
          console.log(`Inserting new event from Google: ${gEvent.id}`);
          const { error: insertError } = await supabase.from('calendar_events').insert(payload);
          if (insertError) console.error("Insert error:", insertError);
          else resultCount++;
        }
      }

      // 1.1 Handle Deletions from Google -> KASA
      // Find events in KASA HUB that have a google_event_id but are not in the pulled list
      const pulledGoogleIds = googleEvents.map((e: any) => e.id);
      if (pulledGoogleIds.length > 0) {
        const { data: eventsToDelete } = await supabase
          .from('calendar_events')
          .select('id, google_event_id')
          .eq('created_by', user.id)
          .not('google_event_id', 'is', null)
          .not('google_event_id', 'in', pulledGoogleIds);
        
        if (eventsToDelete && eventsToDelete.length > 0) {
          console.log(`Deleting ${eventsToDelete.length} events that were removed from Google`);
          await supabase.from('calendar_events').delete().in('id', eventsToDelete.map(e => e.id));
        }
      }


      // Update last_pulled_at
      await supabase.from('google_calendar_connections')
        .update({ last_pulled_at: new Date().toISOString() })
        .eq('user_id', user.id);
    }

    // 2. PUSH: KASA -> Google (Create or Update)
    if (action === "push-event" && eventData) {
      console.log(`Action: Pushing event to Google: ${eventData.id}`);
      const gPayload = {
        summary: eventData.title,
        description: eventData.description,
        start: { dateTime: eventData.starts_at },
        end: { dateTime: eventData.ends_at || new Date(new Date(eventData.starts_at).getTime() + 3600000).toISOString() },
        ...(eventData.kind === 'meeting' && !eventData.google_event_id
          ? {
              conferenceData: {
                createRequest: {
                  requestId: `kasa-${eventData.id}`,
                  conferenceSolutionKey: { type: 'hangoutsMeet' },
                },
              },
            }
          : {}),
      };

      const requestUrl = eventData.google_event_id
        ? `${calendarBase}/events/${encodeURIComponent(eventData.google_event_id)}`
        : `${calendarBase}/events?conferenceDataVersion=1&sendUpdates=all`;

      const method = eventData.google_event_id ? "PUT" : "POST";

      const response = await fetch(requestUrl, {
        method,
        headers: {
          ...googleHeaders,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(gPayload)
      });

      if (response.ok) {
        const created = await response.json();
        const meetUrl = created.hangoutLink
          || created.conferenceData?.entryPoints?.find((entry: { entryPointType?: string; uri?: string }) => entry.entryPointType === 'video')?.uri
          || null;
        await supabase.from('calendar_events')
          .update({
            google_event_id: created.id,
            google_meet_url: meetUrl,
            last_synced_at: new Date().toISOString(),
          })
          .eq('id', eventData.id);
        resultCount = 1;
      } else {
        const errorText = await response.text();
        console.error(`Push error: ${errorText}`);
        throw new Error(`Erro ao enviar para Google: ${errorText}`);
      }
    }

    // 3. DELETE: KASA -> Google
    if (action === "delete-event" && googleEventId) {
      console.log(`Action: Deleting event from Google: ${googleEventId}`);
      const response = await fetch(`https://connector-gateway.lovable.dev/google_calendar/calendar/v3/calendars/primary/events/${googleEventId}`, {
        method: "DELETE",
        headers: gatewayHeaders,
      });
      if (response.ok) resultCount = 1;
    }

    return new Response(JSON.stringify({ success: true, count: resultCount }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Function error:", message);
    return new Response(JSON.stringify({ error: message }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
})