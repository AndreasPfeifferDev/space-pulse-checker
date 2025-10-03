-- Create table for anonymous survey links
CREATE TABLE public.anonymous_links (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  link_token text NOT NULL UNIQUE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  expires_at timestamp with time zone,
  is_active boolean NOT NULL DEFAULT true
);

-- Create table for survey responses
CREATE TABLE public.survey_responses (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  link_token text,
  satisfaction_score integer NOT NULL CHECK (satisfaction_score >= 1 AND satisfaction_score <= 5),
  wellbeing_score integer NOT NULL CHECK (wellbeing_score >= 1 AND wellbeing_score <= 5),
  collaboration_quality integer NOT NULL CHECK (collaboration_quality >= 1 AND collaboration_quality <= 5),
  comments text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  sprint_date date NOT NULL DEFAULT CURRENT_DATE
);

-- Enable RLS
ALTER TABLE public.anonymous_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.survey_responses ENABLE ROW LEVEL SECURITY;

-- RLS Policies for anonymous_links
CREATE POLICY "Admins can manage anonymous links"
  ON public.anonymous_links
  FOR ALL
  USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for survey_responses
CREATE POLICY "Users can view own responses"
  ON public.survey_responses
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own responses"
  ON public.survey_responses
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Anonymous users can insert via link"
  ON public.survey_responses
  FOR INSERT
  WITH CHECK (link_token IS NOT NULL AND user_id IS NULL);

CREATE POLICY "Admins can view all responses"
  ON public.survey_responses
  FOR SELECT
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Team members can view team aggregates"
  ON public.survey_responses
  FOR SELECT
  USING (
    team_id IN (
      SELECT team_id FROM public.profiles WHERE id = auth.uid()
    )
  );

-- Create index for better performance
CREATE INDEX idx_survey_responses_team_date ON public.survey_responses(team_id, sprint_date);
CREATE INDEX idx_survey_responses_user ON public.survey_responses(user_id);
CREATE INDEX idx_anonymous_links_token ON public.anonymous_links(link_token);