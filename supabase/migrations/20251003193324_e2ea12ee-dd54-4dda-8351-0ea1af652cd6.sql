-- Add Communication & Efficiency metrics to survey_responses
ALTER TABLE public.survey_responses
ADD COLUMN communication_effectiveness integer CHECK (communication_effectiveness >= 1 AND communication_effectiveness <= 5),
ADD COLUMN information_accessibility integer CHECK (information_accessibility >= 1 AND information_accessibility <= 5),
ADD COLUMN meeting_efficiency integer CHECK (meeting_efficiency >= 1 AND meeting_efficiency <= 5),
ADD COLUMN workflow_efficiency integer CHECK (workflow_efficiency >= 1 AND workflow_efficiency <= 5),
ADD COLUMN tool_effectiveness integer CHECK (tool_effectiveness >= 1 AND tool_effectiveness <= 5);