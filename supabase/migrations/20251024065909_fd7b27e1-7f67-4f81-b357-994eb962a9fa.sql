-- Create team join codes table
CREATE TABLE public.team_join_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  code TEXT NOT NULL UNIQUE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  max_uses INTEGER DEFAULT NULL,
  times_used INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  role app_role NOT NULL DEFAULT 'user'
);

-- Create indexes for performance
CREATE INDEX idx_team_join_codes_team_id ON public.team_join_codes(team_id);
CREATE INDEX idx_team_join_codes_code ON public.team_join_codes(code) WHERE is_active = true;

-- Enable RLS
ALTER TABLE public.team_join_codes ENABLE ROW LEVEL SECURITY;

-- Admins can manage all codes
CREATE POLICY "Admins can manage join codes"
ON public.team_join_codes FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'));

-- Anyone can validate active codes (needed for signup validation)
CREATE POLICY "Anyone can validate active codes"
ON public.team_join_codes FOR SELECT
TO anon, authenticated
USING (is_active = true AND expires_at > now());