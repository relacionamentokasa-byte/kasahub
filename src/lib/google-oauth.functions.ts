import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { buildGoogleAuthUrl, getCentralGoogleStatus } from "./google-oauth.server";

export const startGoogleCalendarOAuth = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async () => ({ url: await buildGoogleAuthUrl() }));

export const getGoogleCalendarOAuthStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => getCentralGoogleStatus());
