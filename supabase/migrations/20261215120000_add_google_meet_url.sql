ALTER TABLE public.calendar_events
  ADD COLUMN IF NOT EXISTS google_meet_url TEXT;
