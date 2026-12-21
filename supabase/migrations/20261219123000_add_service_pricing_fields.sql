ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS estimated_hours numeric NOT NULL DEFAULT 0 CHECK (estimated_hours >= 0),
  ADD COLUMN IF NOT EXISTS standard_direct_cost numeric NOT NULL DEFAULT 0 CHECK (standard_direct_cost >= 0),
  ADD COLUMN IF NOT EXISTS current_practiced_price numeric NOT NULL DEFAULT 0 CHECK (current_practiced_price >= 0),
  ADD COLUMN IF NOT EXISTS minimum_price numeric NOT NULL DEFAULT 0 CHECK (minimum_price >= 0),
  ADD COLUMN IF NOT EXISTS recommended_price numeric NOT NULL DEFAULT 0 CHECK (recommended_price >= 0);
