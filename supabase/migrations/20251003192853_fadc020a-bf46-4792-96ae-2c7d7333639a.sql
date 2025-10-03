-- Create table for manual metrics (Performance & Activity)
CREATE TABLE public.manual_metrics (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  sprint_date date NOT NULL DEFAULT CURRENT_DATE,
  
  -- Performance metrics
  tasks_completed integer,
  story_points_completed integer,
  code_quality_score integer CHECK (code_quality_score >= 1 AND code_quality_score <= 5),
  bugs_fixed integer,
  
  -- Activity metrics
  commits_count integer,
  pull_requests_count integer,
  code_reviews_count integer,
  deployments_count integer,
  
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE public.manual_metrics ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Admins can manage manual metrics"
  ON public.manual_metrics
  FOR ALL
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Team members can view their team metrics"
  ON public.manual_metrics
  FOR SELECT
  USING (
    team_id IN (
      SELECT team_id FROM public.profiles WHERE id = auth.uid()
    )
  );

-- Add trigger for updated_at
CREATE TRIGGER update_manual_metrics_updated_at
  BEFORE UPDATE ON public.manual_metrics
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for better performance
CREATE INDEX idx_manual_metrics_team_date ON public.manual_metrics(team_id, sprint_date);