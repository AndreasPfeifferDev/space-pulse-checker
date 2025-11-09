-- =====================================================
-- Measure 6: Performance Optimization - Add Composite Indexes
-- =====================================================

-- Index 1: Survey Responses - Team + Sprint Date lookups
-- Used by: getTeamSpaceScores(), Dashboard team scores
CREATE INDEX IF NOT EXISTS idx_survey_responses_team_sprint 
ON survey_responses(team_id, sprint_date DESC) 
WHERE deleted_at IS NULL;

-- Index 2: Survey Responses - User lookups
-- Used by: getUserSpaceScores(), individual dashboard
CREATE INDEX IF NOT EXISTS idx_survey_responses_user_sprint 
ON survey_responses(user_id, sprint_date DESC) 
WHERE deleted_at IS NULL AND user_id IS NOT NULL;

-- Index 3: Manual Metrics - Team + Sprint Date lookups
-- Used by: getTeamSpaceScores(), ManualMetrics component
CREATE INDEX IF NOT EXISTS idx_manual_metrics_team_sprint 
ON manual_metrics(team_id, sprint_date DESC) 
WHERE deleted_at IS NULL;

-- Index 4: Action Items - Team + Status filtering
-- Used by: useActionItems hook, ActionItemBoard
CREATE INDEX IF NOT EXISTS idx_action_items_team_status 
ON sprint_action_items(team_id, status, sprint_date DESC) 
WHERE deleted_at IS NULL;

-- Index 5: Action Items - Assignment lookups
-- Used by: User-specific action item queries
CREATE INDEX IF NOT EXISTS idx_action_items_assigned 
ON sprint_action_items(assigned_to, sprint_date DESC) 
WHERE deleted_at IS NULL AND assigned_to IS NOT NULL;

-- Index 6: Profiles - Team membership lookups
-- Used by: RLS policies, team member queries
CREATE INDEX IF NOT EXISTS idx_profiles_team 
ON profiles(team_id) 
WHERE team_id IS NOT NULL;

-- Index 7: Anonymous Links - Token lookups
-- Used by: Survey anonymous access
CREATE INDEX IF NOT EXISTS idx_anonymous_links_token 
ON anonymous_links(link_token) 
WHERE is_active = true;

-- Index 8: Recommendation History - Team lookups
-- Used by: Recommendation tracking
CREATE INDEX IF NOT EXISTS idx_recommendation_history_team 
ON space_recommendation_history(team_id, shown_at DESC);

-- =====================================================
-- Measure 9: Database RPC Function for Validation
-- =====================================================

-- Function to execute validation queries
CREATE OR REPLACE FUNCTION execute_validation_query(query_text TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  result JSON;
BEGIN
  EXECUTE format('SELECT json_agg(row_to_json(t)) FROM (%s) t', query_text) INTO result;
  RETURN COALESCE(result, '[]'::json);
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION execute_validation_query(TEXT) TO authenticated;