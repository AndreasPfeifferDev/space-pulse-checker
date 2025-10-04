-- ============================================================================
-- Block 1: Datenbank-Grundlagen für SPACE Metrics & Sprint Actions (Korrigiert)
-- ============================================================================

-- ============================================================================
-- 1.1 SPACE Recommendations System
-- ============================================================================

-- Tabelle für verwaltbare Handlungsempfehlungen (IF NOT EXISTS)
CREATE TABLE IF NOT EXISTS public.space_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dimension TEXT NOT NULL CHECK (dimension IN ('satisfaction', 'performance', 'activity', 'communication', 'efficiency')),
  severity_level TEXT NOT NULL CHECK (severity_level IN ('critical', 'needs_attention', 'optimization')),
  score_range_min INTEGER NOT NULL CHECK (score_range_min >= 0 AND score_range_min <= 100),
  score_range_max INTEGER NOT NULL CHECK (score_range_max >= 0 AND score_range_max <= 100),
  category TEXT NOT NULL,
  title_de TEXT NOT NULL,
  title_en TEXT NOT NULL,
  description_de TEXT NOT NULL,
  description_en TEXT NOT NULL,
  action_items_de JSONB DEFAULT '[]'::jsonb,
  action_items_en JSONB DEFAULT '[]'::jsonb,
  priority INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT valid_score_range CHECK (score_range_min <= score_range_max)
);

-- Indizes nur erstellen wenn nicht vorhanden
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_space_recommendations_dimension') THEN
    CREATE INDEX idx_space_recommendations_dimension ON public.space_recommendations(dimension, is_active);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_space_recommendations_score') THEN
    CREATE INDEX idx_space_recommendations_score ON public.space_recommendations(score_range_min, score_range_max);
  END IF;
END $$;

-- RLS aktivieren
ALTER TABLE public.space_recommendations ENABLE ROW LEVEL SECURITY;

-- Policies nur erstellen wenn nicht vorhanden
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'space_recommendations' 
    AND policyname = 'Everyone can view active recommendations'
  ) THEN
    CREATE POLICY "Everyone can view active recommendations"
    ON public.space_recommendations FOR SELECT
    USING (is_active = true OR has_role(auth.uid(), 'admin'));
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'space_recommendations' 
    AND policyname = 'Admins can manage recommendations'
  ) THEN
    CREATE POLICY "Admins can manage recommendations"
    ON public.space_recommendations FOR ALL
    USING (has_role(auth.uid(), 'admin'));
  END IF;
END $$;

-- Trigger für updated_at
DROP TRIGGER IF EXISTS update_space_recommendations_updated_at ON public.space_recommendations;
CREATE TRIGGER update_space_recommendations_updated_at
BEFORE UPDATE ON public.space_recommendations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Optional: Tracking welche Empfehlungen angezeigt wurden
CREATE TABLE IF NOT EXISTS public.space_recommendation_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE,
  recommendation_id UUID REFERENCES public.space_recommendations(id) ON DELETE CASCADE,
  shown_at TIMESTAMPTZ DEFAULT NOW(),
  was_helpful BOOLEAN,
  feedback_notes TEXT
);

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_recommendation_history_team') THEN
    CREATE INDEX idx_recommendation_history_team ON public.space_recommendation_history(team_id, shown_at);
  END IF;
END $$;

ALTER TABLE public.space_recommendation_history ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'space_recommendation_history' 
    AND policyname = 'Team members can view their history'
  ) THEN
    CREATE POLICY "Team members can view their history"
    ON public.space_recommendation_history FOR SELECT
    USING (team_id IN (SELECT team_id FROM public.profiles WHERE id = auth.uid()));
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'space_recommendation_history' 
    AND policyname = 'Admins can manage history'
  ) THEN
    CREATE POLICY "Admins can manage history"
    ON public.space_recommendation_history FOR ALL
    USING (has_role(auth.uid(), 'admin'));
  END IF;
END $$;

-- ============================================================================
-- 1.2 Sprint Action Items System
-- ============================================================================

-- Haupttabelle für Sprint-Aufgaben
CREATE TABLE IF NOT EXISTS public.sprint_action_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE NOT NULL,
  sprint_date DATE NOT NULL,
  
  space_dimension TEXT CHECK (space_dimension IN ('satisfaction', 'performance', 'activity', 'communication', 'efficiency')),
  space_score INTEGER CHECK (space_score >= 0 AND space_score <= 100),
  recommendation_id UUID REFERENCES public.space_recommendations(id) ON DELETE SET NULL,
  
  title_de TEXT NOT NULL,
  title_en TEXT NOT NULL,
  description_de TEXT,
  description_en TEXT,
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  
  status TEXT DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'completed', 'cancelled')),
  assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ,
  
  completed_at TIMESTAMPTZ,
  completed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  completion_notes TEXT,
  
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  due_date DATE,
  
  estimated_effort_hours INTEGER,
  actual_effort_hours INTEGER,
  
  deleted_at TIMESTAMPTZ
);

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_sprint_action_items_team_sprint') THEN
    CREATE INDEX idx_sprint_action_items_team_sprint ON public.sprint_action_items(team_id, sprint_date) WHERE deleted_at IS NULL;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_sprint_action_items_assigned') THEN
    CREATE INDEX idx_sprint_action_items_assigned ON public.sprint_action_items(assigned_to, status) WHERE deleted_at IS NULL;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_sprint_action_items_dimension') THEN
    CREATE INDEX idx_sprint_action_items_dimension ON public.sprint_action_items(space_dimension, space_score) WHERE deleted_at IS NULL;
  END IF;
END $$;

ALTER TABLE public.sprint_action_items ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'sprint_action_items' 
    AND policyname = 'Team members can view their team tasks'
  ) THEN
    CREATE POLICY "Team members can view their team tasks"
    ON public.sprint_action_items FOR SELECT
    USING (
      deleted_at IS NULL AND (
        team_id IN (SELECT team_id FROM public.profiles WHERE id = auth.uid()) OR
        has_role(auth.uid(), 'admin')
      )
    );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'sprint_action_items' 
    AND policyname = 'Users can update their assigned tasks'
  ) THEN
    CREATE POLICY "Users can update their assigned tasks"
    ON public.sprint_action_items FOR UPDATE
    USING (deleted_at IS NULL AND assigned_to = auth.uid())
    WITH CHECK (deleted_at IS NULL AND assigned_to = auth.uid());
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'sprint_action_items' 
    AND policyname = 'Admins can manage all tasks'
  ) THEN
    CREATE POLICY "Admins can manage all tasks"
    ON public.sprint_action_items FOR ALL
    USING (has_role(auth.uid(), 'admin'));
  END IF;
END $$;

DROP TRIGGER IF EXISTS update_sprint_action_items_updated_at ON public.sprint_action_items;
CREATE TRIGGER update_sprint_action_items_updated_at
BEFORE UPDATE ON public.sprint_action_items
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Weitere Tabellen...
CREATE TABLE IF NOT EXISTS public.sprint_action_item_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action_item_id UUID REFERENCES public.sprint_action_items(id) ON DELETE CASCADE NOT NULL,
  reminder_type TEXT NOT NULL CHECK (reminder_type IN ('email', 'in_app', 'both')),
  scheduled_for TIMESTAMPTZ NOT NULL,
  sent_at TIMESTAMPTZ,
  recipient_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  error_message TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_reminders_scheduled') THEN
    CREATE INDEX idx_reminders_scheduled ON public.sprint_action_item_reminders(scheduled_for, status);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_reminders_recipient') THEN
    CREATE INDEX idx_reminders_recipient ON public.sprint_action_item_reminders(recipient_id, status);
  END IF;
END $$;

ALTER TABLE public.sprint_action_item_reminders ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'sprint_action_item_reminders' AND policyname = 'Users can view their reminders') THEN
    CREATE POLICY "Users can view their reminders"
    ON public.sprint_action_item_reminders FOR SELECT
    USING (recipient_id = auth.uid() OR has_role(auth.uid(), 'admin'));
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'sprint_action_item_reminders' AND policyname = 'Admins can manage reminders') THEN
    CREATE POLICY "Admins can manage reminders"
    ON public.sprint_action_item_reminders FOR ALL
    USING (has_role(auth.uid(), 'admin'));
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.sprint_action_item_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action_item_id UUID REFERENCES public.sprint_action_items(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  comment_text TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_comments_action_item') THEN
    CREATE INDEX idx_comments_action_item ON public.sprint_action_item_comments(action_item_id, created_at);
  END IF;
END $$;

ALTER TABLE public.sprint_action_item_comments ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'sprint_action_item_comments' AND policyname = 'Team members can view comments on their team tasks') THEN
    CREATE POLICY "Team members can view comments on their team tasks"
    ON public.sprint_action_item_comments FOR SELECT
    USING (
      action_item_id IN (
        SELECT id FROM public.sprint_action_items 
        WHERE team_id IN (SELECT team_id FROM public.profiles WHERE id = auth.uid())
      ) OR has_role(auth.uid(), 'admin')
    );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'sprint_action_item_comments' AND policyname = 'Team members can add comments') THEN
    CREATE POLICY "Team members can add comments"
    ON public.sprint_action_item_comments FOR INSERT
    WITH CHECK (user_id = auth.uid());
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'sprint_action_item_comments' AND policyname = 'Users can update their own comments') THEN
    CREATE POLICY "Users can update their own comments"
    ON public.sprint_action_item_comments FOR UPDATE
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());
  END IF;
END $$;

DROP TRIGGER IF EXISTS update_comments_updated_at ON public.sprint_action_item_comments;
CREATE TRIGGER update_comments_updated_at
BEFORE UPDATE ON public.sprint_action_item_comments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.sprint_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE NOT NULL,
  sprint_date DATE NOT NULL,
  total_items INTEGER NOT NULL DEFAULT 0,
  completed_items INTEGER NOT NULL DEFAULT 0,
  completion_rate DECIMAL(5,2),
  space_score_before JSONB,
  space_score_after JSONB,
  improvement_percentage DECIMAL(5,2),
  completed_at TIMESTAMPTZ DEFAULT NOW(),
  completed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  retrospective_notes TEXT,
  UNIQUE(team_id, sprint_date)
);

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_sprint_completions_team') THEN
    CREATE INDEX idx_sprint_completions_team ON public.sprint_completions(team_id, sprint_date);
  END IF;
END $$;

ALTER TABLE public.sprint_completions ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'sprint_completions' AND policyname = 'Team members can view their sprint completions') THEN
    CREATE POLICY "Team members can view their sprint completions"
    ON public.sprint_completions FOR SELECT
    USING (
      team_id IN (SELECT team_id FROM public.profiles WHERE id = auth.uid()) OR
      has_role(auth.uid(), 'admin')
    );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'sprint_completions' AND policyname = 'Admins can manage sprint completions') THEN
    CREATE POLICY "Admins can manage sprint completions"
    ON public.sprint_completions FOR ALL
    USING (has_role(auth.uid(), 'admin'));
  END IF;
END $$;

-- ============================================================================
-- 1.3 Zukunftssichere Erweiterungen bestehender Tabellen
-- ============================================================================

ALTER TABLE public.teams 
ADD COLUMN IF NOT EXISTS organization_id UUID,
ADD COLUMN IF NOT EXISTS settings JSONB DEFAULT '{}'::jsonb;

ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS organization_id UUID,
ADD COLUMN IF NOT EXISTS preferences JSONB DEFAULT '{}'::jsonb;

ALTER TABLE public.survey_responses 
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

ALTER TABLE public.manual_metrics 
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- ============================================================================
-- Seed-Daten: Standard-Empfehlungen (nur wenn Tabelle leer ist)
-- ============================================================================

INSERT INTO public.space_recommendations (dimension, severity_level, score_range_min, score_range_max, category, title_de, title_en, description_de, description_en, action_items_de, action_items_en, priority)
SELECT * FROM (VALUES
  ('satisfaction', 'critical', 0, 39, 'burnoutPrevention', 
   'Burnout-Prävention', 'Burnout Prevention',
   'Kritisch niedrige Zufriedenheit erfordert sofortige Maßnahmen zur Verhinderung von Burnout.',
   'Critically low satisfaction requires immediate action to prevent burnout.',
   '["1:1 Gespräche mit jedem Team-Mitglied führen", "Arbeitsbelastung sofort reduzieren", "Externe Unterstützung erwägen (Coaching/Beratung)", "Überstunden-Monitoring einführen"]'::jsonb,
   '["Conduct 1:1 conversations with each team member", "Immediately reduce workload", "Consider external support (coaching/counseling)", "Introduce overtime monitoring"]'::jsonb,
   1),
  
  ('satisfaction', 'critical', 0, 39, 'workloadManagement', 
   'Überlastung reduzieren', 'Reduce Overload',
   'Sofortige Priorisierung erforderlich - nicht-kritische Aufgaben verschieben.',
   'Immediate prioritization required - postpone non-critical tasks.',
   '["Sprint-Kapazität um 30% reduzieren", "Nicht-kritische Features in Backlog verschieben", "Zusätzliche Ressourcen anfordern"]'::jsonb,
   '["Reduce sprint capacity by 30%", "Move non-critical features to backlog", "Request additional resources"]'::jsonb,
   1),
  
  ('satisfaction', 'needs_attention', 40, 59, 'workLifeBalance', 
   'Work-Life Balance verbessern', 'Improve Work-Life Balance',
   'Die Zufriedenheit liegt unter dem Zielwert. Flexible Arbeitsmodelle können helfen.',
   'Satisfaction is below target. Flexible work models can help.',
   '["Flexible Arbeitszeiten einführen oder erweitern", "Home-Office Optionen ausbauen", "Core Hours (10-15 Uhr) ohne Meetings etablieren"]'::jsonb,
   '["Introduce or expand flexible working hours", "Expand home office options", "Establish core hours (10am-3pm) without meetings"]'::jsonb,
   2),
  
  ('satisfaction', 'needs_attention', 40, 59, 'recognition', 
   'Anerkennung & Wertschätzung', 'Recognition & Appreciation',
   'Team-Erfolge sollten regelmäßig gefeiert werden.',
   'Team successes should be celebrated regularly.',
   '["Monatliche Retrospektiven mit Erfolgs-Fokus", "Peer-Recognition-System einführen", "Team-Achievements visualisieren"]'::jsonb,
   '["Monthly retrospectives with success focus", "Introduce peer recognition system", "Visualize team achievements"]'::jsonb,
   2),
  
  ('performance', 'critical', 0, 39, 'blockerRemoval', 
   'Blocker beseitigen', 'Remove Blockers',
   'Performance ist kritisch niedrig - sofortige Identifikation und Beseitigung von Blockern erforderlich.',
   'Performance is critically low - immediate identification and removal of blockers required.',
   '["Daily Standup: Blocker-fokussiert gestalten", "Blocker-Board einführen (sichtbar für alle)", "Dedicated Blocker-Removal Time (2h/Tag)"]'::jsonb,
   '["Redesign daily standup: focus on blockers", "Introduce blocker board (visible to all)", "Dedicated blocker removal time (2h/day)"]'::jsonb,
   1),
  
  ('performance', 'critical', 0, 39, 'technicalDebt', 
   'Technische Schulden abbauen', 'Reduce Technical Debt',
   'Technischer Schulden-Sprint: Eine Woche ausschließlich Qualitätsverbesserung.',
   'Technical debt sprint: One week dedicated to quality improvements only.',
   '["1 Sprint nur für Refactoring reservieren", "Kritische Tech Debt Items priorisieren", "Code-Quality-Metriken einführen"]'::jsonb,
   '["Reserve 1 sprint for refactoring only", "Prioritize critical tech debt items", "Introduce code quality metrics"]'::jsonb,
   1),
  
  ('performance', 'needs_attention', 40, 59, 'codeQuality', 
   'Code-Qualität verbessern', 'Improve Code Quality',
   'Die Code-Qualität liegt unter dem Zielwert. Pair Programming und Reviews helfen.',
   'Code quality is below target. Pair programming and reviews help.',
   '["Pair Programming Sessions (2x pro Woche)", "Code Review Guidelines definieren", "Test-Coverage auf mindestens 80% erhöhen", "Automatische Code-Quality-Checks (Linter, SonarQube)"]'::jsonb,
   '["Pair programming sessions (2x per week)", "Define code review guidelines", "Increase test coverage to at least 80%", "Automated code quality checks (linter, SonarQube)"]'::jsonb,
   2),
  
  ('performance', 'needs_attention', 40, 59, 'techDebtManagement', 
   'Technical Debt Management', 'Technical Debt Management',
   '20% der Sprint-Kapazität sollte für Refactoring reserviert werden.',
   '20% of sprint capacity should be reserved for refactoring.',
   '["20% der Story Points für Tech Debt reservieren", "Tech Debt Backlog pflegen", "Monatliches Tech Debt Review"]'::jsonb,
   '["Reserve 20% of story points for tech debt", "Maintain tech debt backlog", "Monthly tech debt review"]'::jsonb,
   2),
  
  ('activity', 'critical', 0, 39, 'activityBlockers', 
   'Entwicklungs-Flow wiederherstellen', 'Restore Development Flow',
   'Extrem niedrige Aktivität - Blocker-Review dringend erforderlich.',
   'Extremely low activity - blocker review urgently required.',
   '["Sofortiges Team-Meeting: Warum so wenig Aktivität?", "Prozess-Bottlenecks identifizieren", "Externe Hindernisse eskalieren"]'::jsonb,
   '["Immediate team meeting: Why so little activity?", "Identify process bottlenecks", "Escalate external obstacles"]'::jsonb,
   1),
  
  ('activity', 'needs_attention', 40, 59, 'deploymentFrequency', 
   'Deployment-Frequenz erhöhen', 'Increase Deployment Frequency',
   'CI/CD-Pipeline optimieren für häufigere Deployments.',
   'Optimize CI/CD pipeline for more frequent deployments.',
   '["CI/CD Pipeline analysieren und optimieren", "Automatische Tests erweitern", "Feature Flags für safer Rollouts", "Ziel: Tägliche Deployments"]'::jsonb,
   '["Analyze and optimize CI/CD pipeline", "Expand automated tests", "Feature flags for safer rollouts", "Target: Daily deployments"]'::jsonb,
   2),
  
  ('activity', 'needs_attention', 40, 59, 'codeReviewCulture', 
   'Code Review Kultur stärken', 'Strengthen Code Review Culture',
   'Code Reviews sollten schneller und effektiver werden.',
   'Code reviews should become faster and more effective.',
   '["Code Review Guidelines definieren", "Max. 24h Response-Zeit festlegen", "Review-Buddies etablieren", "Kleine PRs fördern (<300 LoC)"]'::jsonb,
   '["Define code review guidelines", "Set max. 24h response time", "Establish review buddies", "Encourage small PRs (<300 LoC)"]'::jsonb,
   2),
  
  ('communication', 'critical', 0, 39, 'communicationSilos', 
   'Kommunikations-Silos aufbrechen', 'Break Communication Silos',
   'Kritische Kommunikationsprobleme - cross-funktionale Workshops erforderlich.',
   'Critical communication problems - cross-functional workshops required.',
   '["Cross-funktionale Workshops organisieren", "Team-übergreifende Retrospektiven", "Kommunikations-Protokoll etablieren"]'::jsonb,
   '["Organize cross-functional workshops", "Cross-team retrospectives", "Establish communication protocol"]'::jsonb,
   1),
  
  ('communication', 'needs_attention', 40, 59, 'meetingEfficiency', 
   'Meeting-Effizienz steigern', 'Increase Meeting Efficiency',
   'Meetings sollten effizienter gestaltet werden.',
   'Meetings should be designed more efficiently.',
   '["Meeting-Audit durchführen: Welche sind nötig?", "Agendas verpflichtend machen", "Timeboxing einführen", "No-Meeting Zeiten etablieren (z.B. Mittwoch Nachmittag)"]'::jsonb,
   '["Conduct meeting audit: Which are necessary?", "Make agendas mandatory", "Introduce timeboxing", "Establish no-meeting times (e.g., Wednesday afternoon)"]'::jsonb,
   2),
  
  ('communication', 'needs_attention', 40, 59, 'documentation', 
   'Dokumentation verbessern', 'Improve Documentation',
   'Team-Wissen sollte besser dokumentiert und zugänglich sein.',
   'Team knowledge should be better documented and accessible.',
   '["Wiki oder Confluence für Team-Wissen einführen", "README-First Kultur etablieren", "Onboarding-Dokumentation erstellen"]'::jsonb,
   '["Introduce wiki or Confluence for team knowledge", "Establish README-first culture", "Create onboarding documentation"]'::jsonb,
   2),
  
  ('efficiency', 'critical', 0, 39, 'processChaos', 
   'Prozess-Chaos beseitigen', 'Eliminate Process Chaos',
   'Workflows müssen radikal vereinfacht werden.',
   'Workflows need to be radically simplified.',
   '["Prozess-Workshop: Workflows radikal vereinfachen", "Unnötige Approval-Schritte entfernen", "Automatisierungspotenzial identifizieren"]'::jsonb,
   '["Process workshop: Radically simplify workflows", "Remove unnecessary approval steps", "Identify automation potential"]'::jsonb,
   1),
  
  ('efficiency', 'needs_attention', 40, 59, 'toolStack', 
   'Tool-Stack optimieren', 'Optimize Tool Stack',
   'Redundante Tools eliminieren und Best Practices schulen.',
   'Eliminate redundant tools and train best practices.',
   '["Tool-Audit: Welche Tools werden wirklich genutzt?", "Redundante Tools konsolidieren", "Tool-Training für das Team", "Tool-Champions benennen"]'::jsonb,
   '["Tool audit: Which tools are actually used?", "Consolidate redundant tools", "Tool training for the team", "Assign tool champions"]'::jsonb,
   2),
  
  ('efficiency', 'needs_attention', 40, 59, 'focusTime', 
   'Focus-Zeit schützen', 'Protect Focus Time',
   'Deep Work Blöcke ohne Unterbrechungen ermöglichen.',
   'Enable deep work blocks without interruptions.',
   '["2-4h \"Deep Work\" Blöcke täglich reservieren", "Notification-freie Zeiten etablieren", "Async-First Kommunikation fördern"]'::jsonb,
   '["Reserve 2-4h \"deep work\" blocks daily", "Establish notification-free times", "Encourage async-first communication"]'::jsonb,
   2)
) AS new_recs
WHERE NOT EXISTS (SELECT 1 FROM public.space_recommendations LIMIT 1);