-- Add Foreign Key Constraints for referential integrity

-- 1. anonymous_links → teams
ALTER TABLE public.anonymous_links
ADD CONSTRAINT fk_anonymous_links_team
FOREIGN KEY (team_id) REFERENCES public.teams(id) ON DELETE CASCADE;

-- 2. manual_metrics → teams
ALTER TABLE public.manual_metrics
ADD CONSTRAINT fk_manual_metrics_team
FOREIGN KEY (team_id) REFERENCES public.teams(id) ON DELETE CASCADE;

-- 3. manual_metrics → profiles (created_by)
ALTER TABLE public.manual_metrics
ADD CONSTRAINT fk_manual_metrics_created_by
FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 4. profiles → teams
ALTER TABLE public.profiles
ADD CONSTRAINT fk_profiles_team
FOREIGN KEY (team_id) REFERENCES public.teams(id) ON DELETE SET NULL;

-- 5. survey_responses → teams
ALTER TABLE public.survey_responses
ADD CONSTRAINT fk_survey_responses_team
FOREIGN KEY (team_id) REFERENCES public.teams(id) ON DELETE CASCADE;

-- 6. survey_responses → profiles (user_id)
ALTER TABLE public.survey_responses
ADD CONSTRAINT fk_survey_responses_user
FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 7. space_recommendation_history → teams
ALTER TABLE public.space_recommendation_history
ADD CONSTRAINT fk_recommendation_history_team
FOREIGN KEY (team_id) REFERENCES public.teams(id) ON DELETE CASCADE;

-- 8. space_recommendation_history → space_recommendations
ALTER TABLE public.space_recommendation_history
ADD CONSTRAINT fk_recommendation_history_recommendation
FOREIGN KEY (recommendation_id) REFERENCES public.space_recommendations(id) ON DELETE CASCADE;

-- 9. sprint_action_items → teams
ALTER TABLE public.sprint_action_items
ADD CONSTRAINT fk_sprint_action_items_team
FOREIGN KEY (team_id) REFERENCES public.teams(id) ON DELETE CASCADE;

-- 10. sprint_action_items → profiles (assigned_to)
ALTER TABLE public.sprint_action_items
ADD CONSTRAINT fk_sprint_action_items_assigned_to
FOREIGN KEY (assigned_to) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 11. sprint_action_items → profiles (created_by)
ALTER TABLE public.sprint_action_items
ADD CONSTRAINT fk_sprint_action_items_created_by
FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 12. sprint_action_items → profiles (completed_by)
ALTER TABLE public.sprint_action_items
ADD CONSTRAINT fk_sprint_action_items_completed_by
FOREIGN KEY (completed_by) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 13. sprint_action_items → profiles (assigned_by)
ALTER TABLE public.sprint_action_items
ADD CONSTRAINT fk_sprint_action_items_assigned_by
FOREIGN KEY (assigned_by) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 14. sprint_action_items → space_recommendations
ALTER TABLE public.sprint_action_items
ADD CONSTRAINT fk_sprint_action_items_recommendation
FOREIGN KEY (recommendation_id) REFERENCES public.space_recommendations(id) ON DELETE SET NULL;

-- 15. sprint_action_item_comments → sprint_action_items
ALTER TABLE public.sprint_action_item_comments
ADD CONSTRAINT fk_comments_action_item
FOREIGN KEY (action_item_id) REFERENCES public.sprint_action_items(id) ON DELETE CASCADE;

-- 16. sprint_action_item_comments → profiles
ALTER TABLE public.sprint_action_item_comments
ADD CONSTRAINT fk_comments_user
FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- 17. sprint_action_item_reminders → sprint_action_items
ALTER TABLE public.sprint_action_item_reminders
ADD CONSTRAINT fk_reminders_action_item
FOREIGN KEY (action_item_id) REFERENCES public.sprint_action_items(id) ON DELETE CASCADE;

-- 18. sprint_action_item_reminders → profiles (recipient_id)
ALTER TABLE public.sprint_action_item_reminders
ADD CONSTRAINT fk_reminders_recipient
FOREIGN KEY (recipient_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- 19. sprint_action_item_reminders → profiles (created_by)
ALTER TABLE public.sprint_action_item_reminders
ADD CONSTRAINT fk_reminders_created_by
FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- 20. sprint_completions → teams
ALTER TABLE public.sprint_completions
ADD CONSTRAINT fk_sprint_completions_team
FOREIGN KEY (team_id) REFERENCES public.teams(id) ON DELETE CASCADE;

-- 21. sprint_completions → profiles (completed_by)
ALTER TABLE public.sprint_completions
ADD CONSTRAINT fk_sprint_completions_completed_by
FOREIGN KEY (completed_by) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- Add indexes for better query performance on foreign keys
CREATE INDEX IF NOT EXISTS idx_anonymous_links_team_id ON public.anonymous_links(team_id);
CREATE INDEX IF NOT EXISTS idx_manual_metrics_team_id ON public.manual_metrics(team_id);
CREATE INDEX IF NOT EXISTS idx_profiles_team_id ON public.profiles(team_id);
CREATE INDEX IF NOT EXISTS idx_survey_responses_team_id ON public.survey_responses(team_id);
CREATE INDEX IF NOT EXISTS idx_survey_responses_user_id ON public.survey_responses(user_id);
CREATE INDEX IF NOT EXISTS idx_sprint_action_items_team_id ON public.sprint_action_items(team_id);
CREATE INDEX IF NOT EXISTS idx_sprint_action_items_assigned_to ON public.sprint_action_items(assigned_to);
CREATE INDEX IF NOT EXISTS idx_sprint_action_item_comments_action_item_id ON public.sprint_action_item_comments(action_item_id);