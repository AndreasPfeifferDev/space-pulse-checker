import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import Navigation from "@/components/Navigation";
import { ArrowLeft } from "lucide-react";
import { z } from "zod";
import { useRetryOperation } from "@/hooks/useRetryOperation";
import { useAuth } from "@/hooks/useAuth";

// Note: Validation messages use hardcoded strings since Zod schema is defined outside component
// They will be handled in the form validation feedback
const surveySchema = z.object({
  satisfaction: z.number().int().min(1).max(5),
  wellbeing: z.number().int().min(1).max(5),
  collaboration: z.number().int().min(1).max(5),
  communication: z.number().int().min(1).max(5),
  infoAccess: z.number().int().min(1).max(5),
  meetingEff: z.number().int().min(1).max(5),
  workflowEff: z.number().int().min(1).max(5),
  toolEff: z.number().int().min(1).max(5),
  comments: z.string().max(5000).optional(),
});

const Survey = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useTranslation();
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [teamId, setTeamId] = useState<string | null>(null);
  const [teamName, setTeamName] = useState<string>("");
  
  const [satisfaction, setSatisfaction] = useState<string>("");
  const [wellbeing, setWellbeing] = useState<string>("");
  const [collaboration, setCollaboration] = useState<string>("");
  const [communication, setCommunication] = useState<string>("");
  const [infoAccess, setInfoAccess] = useState<string>("");
  const [meetingEff, setMeetingEff] = useState<string>("");
  const [workflowEff, setWorkflowEff] = useState<string>("");
  const [toolEff, setToolEff] = useState<string>("");
  const [comments, setComments] = useState<string>("");

  useEffect(() => {
    // Wait for auth to load
    if (authLoading) return;

    const init = async () => {
      console.log('Survey init - user:', user?.id, 'authLoading:', authLoading);

      if (token) {
        // Anonymous survey via link
        const { data: linkData, error } = await supabase
          .from('anonymous_links')
          .select('team_id, is_active, teams(name)')
          .eq('link_token', token)
          .maybeSingle();

        if (error || !linkData || !linkData.is_active) {
          toast({
            title: t('survey.toast.invalidLinkTitle'),
            description: t('survey.toast.invalidLinkDescription'),
            variant: "destructive",
          });
          navigate("/");
          return;
        }

        setTeamId(linkData.team_id);
        setTeamName((linkData.teams as any)?.name || "");
      } else if (user) {
        // Authenticated user survey - mirror dashboard logic
        console.log('Survey: fetching profile for user via getUser:', user.id);

        const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();

        if (authError) {
          console.error('Survey: getUser error:', authError);
        }

        if (!authUser) {
          console.warn('Survey: no auth user found, redirecting to auth');
          navigate("/auth");
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('team_id, teams!fk_profiles_team(name)')
          .eq('id', authUser.id)
          .maybeSingle();

        console.log('Survey: profile query result:', { profile, error: profileError });

        if (profileError) {
          console.error('Survey: profile query failed:', profileError);
          // If RLS error (PGRST301) or no profile, retry after delay
          if (profileError.code === 'PGRST301' || !profile) {
            console.log('Survey: retrying profile query after delay...');
            await new Promise(resolve => setTimeout(resolve, 500));

            const { data: retryProfile, error: retryError } = await supabase
              .from('profiles')
              .select('team_id, teams!fk_profiles_team(name)')
              .eq('id', authUser.id)
              .maybeSingle();

            console.log('Survey: retry result:', { retryProfile, retryError });

            if (retryProfile?.team_id) {
              setTeamId(retryProfile.team_id);
              setTeamName((retryProfile.teams as any)?.name || "");
            } else {
              console.error('Survey: profile still not found after retry');
            }
          }
        } else if (profile?.team_id) {
          setTeamId(profile.team_id);
          setTeamName((profile.teams as any)?.name || "");
        } else {
          console.warn('Survey: profile found but no team_id:', profile);
        }
      } else {
        console.log('No user or token, redirecting to auth');
        navigate("/auth");
        return;
      }

      setLoading(false);
    };

    init();
  }, [token, navigate, toast, user, authLoading, t]);

  const { executeWithRetry, isRetrying } = useRetryOperation({
    maxAttempts: 3,
    initialDelayMs: 1000,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate form data with Zod
    const formData = {
      satisfaction: satisfaction ? parseInt(satisfaction) : 0,
      wellbeing: wellbeing ? parseInt(wellbeing) : 0,
      collaboration: collaboration ? parseInt(collaboration) : 0,
      communication: communication ? parseInt(communication) : 0,
      infoAccess: infoAccess ? parseInt(infoAccess) : 0,
      meetingEff: meetingEff ? parseInt(meetingEff) : 0,
      workflowEff: workflowEff ? parseInt(workflowEff) : 0,
      toolEff: toolEff ? parseInt(toolEff) : 0,
      comments: comments.trim(),
    };

    const validation = surveySchema.safeParse(formData);
    
    if (!validation.success) {
      toast({
        title: t('survey.toast.errorTitle'),
        description: t('survey.validation.required'),
        variant: "destructive",
      });
      return;
    }

    if (!teamId) {
      toast({
        title: t('survey.errorSaving'),
        description: t('survey.errorNoTeam'),
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);

    try {
      await executeWithRetry(
        async () => {
          const { error } = await supabase
            .from('survey_responses')
            .insert({
              user_id: user?.id || null,
              team_id: teamId,
              link_token: token || null,
              satisfaction_score: parseInt(satisfaction),
              wellbeing_score: parseInt(wellbeing),
              collaboration_quality: parseInt(collaboration),
              communication_effectiveness: parseInt(communication),
              information_accessibility: parseInt(infoAccess),
              meeting_efficiency: parseInt(meetingEff),
              workflow_efficiency: parseInt(workflowEff),
              tool_effectiveness: parseInt(toolEff),
              comments: comments.trim() || null,
            });
          
          if (error) throw error;
          return {};
        },
        (attempt, error) => {
          console.log(`Survey submission retry attempt ${attempt}:`, error);
        }
      );

      toast({
        title: t('survey.successSaving'),
        description: t('survey.successMessage'),
      });

      if (user) {
        navigate("/dashboard");
      } else {
        // Show success message for anonymous users
        toast({
          title: t('survey.toast.successTitle'),
          description: t('survey.toast.successDescription'),
        });
        setSatisfaction("");
        setWellbeing("");
        setCollaboration("");
        setCommunication("");
        setInfoAccess("");
        setMeetingEff("");
        setWorkflowEff("");
        setToolEff("");
        setComments("");
      }
    } catch (error: any) {
      console.error('Survey submission error:', error);
      toast({
        title: t('survey.toast.errorTitle'),
        description: t('survey.toast.genericError'),
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4 pt-20">
      <Navigation />
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div className="flex items-center gap-2 mb-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(user ? "/" : "/auth")}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </div>
          <CardTitle>{t('survey.title')}</CardTitle>
          <CardDescription>
            {teamName && `${t('survey.teamLabel', { teamName })} - `}
            {t('survey.description')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-3">
              <Label>{t('survey.questions.satisfaction')}</Label>
              <RadioGroup value={satisfaction} onValueChange={setSatisfaction}>
                {[1, 2, 3, 4, 5].map((score) => (
                  <div key={score} className="flex items-center space-x-2">
                    <RadioGroupItem value={score.toString()} id={`sat-${score}`} />
                    <Label htmlFor={`sat-${score}`} className="font-normal">
                      {score} - {score === 1 ? t('survey.ratings.satisfaction.1') : score === 5 ? t('survey.ratings.satisfaction.5') : ""}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-3">
              <Label>{t('survey.questions.wellbeing')}</Label>
              <RadioGroup value={wellbeing} onValueChange={setWellbeing}>
                {[1, 2, 3, 4, 5].map((score) => (
                  <div key={score} className="flex items-center space-x-2">
                    <RadioGroupItem value={score.toString()} id={`well-${score}`} />
                    <Label htmlFor={`well-${score}`} className="font-normal">
                      {score} - {score === 1 ? t('survey.ratings.wellbeing.1') : score === 5 ? t('survey.ratings.wellbeing.5') : ""}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-3">
              <Label>{t('survey.questions.collaboration')}</Label>
              <RadioGroup value={collaboration} onValueChange={setCollaboration}>
                {[1, 2, 3, 4, 5].map((score) => (
                  <div key={score} className="flex items-center space-x-2">
                    <RadioGroupItem value={score.toString()} id={`coll-${score}`} />
                    <Label htmlFor={`coll-${score}`} className="font-normal">
                      {score} - {score === 1 ? t('survey.ratings.collaboration.1') : score === 5 ? t('survey.ratings.collaboration.5') : ""}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-3">
              <Label>{t('survey.questions.communication')}</Label>
              <RadioGroup value={communication} onValueChange={setCommunication}>
                {[1, 2, 3, 4, 5].map((score) => (
                  <div key={score} className="flex items-center space-x-2">
                    <RadioGroupItem value={score.toString()} id={`comm-${score}`} />
                    <Label htmlFor={`comm-${score}`} className="font-normal">
                      {score} - {score === 1 ? t('survey.ratings.communication.1') : score === 5 ? t('survey.ratings.communication.5') : ""}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-3">
              <Label>{t('survey.questions.infoAccess')}</Label>
              <RadioGroup value={infoAccess} onValueChange={setInfoAccess}>
                {[1, 2, 3, 4, 5].map((score) => (
                  <div key={score} className="flex items-center space-x-2">
                    <RadioGroupItem value={score.toString()} id={`info-${score}`} />
                    <Label htmlFor={`info-${score}`} className="font-normal">
                      {score} - {score === 1 ? t('survey.ratings.infoAccess.1') : score === 5 ? t('survey.ratings.infoAccess.5') : ""}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-3">
              <Label>{t('survey.questions.meetingEff')}</Label>
              <RadioGroup value={meetingEff} onValueChange={setMeetingEff}>
                {[1, 2, 3, 4, 5].map((score) => (
                  <div key={score} className="flex items-center space-x-2">
                    <RadioGroupItem value={score.toString()} id={`meet-${score}`} />
                    <Label htmlFor={`meet-${score}`} className="font-normal">
                      {score} - {score === 1 ? t('survey.ratings.meetingEff.1') : score === 5 ? t('survey.ratings.meetingEff.5') : ""}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-3">
              <Label>{t('survey.questions.workflowEff')}</Label>
              <RadioGroup value={workflowEff} onValueChange={setWorkflowEff}>
                {[1, 2, 3, 4, 5].map((score) => (
                  <div key={score} className="flex items-center space-x-2">
                    <RadioGroupItem value={score.toString()} id={`work-${score}`} />
                    <Label htmlFor={`work-${score}`} className="font-normal">
                      {score} - {score === 1 ? t('survey.ratings.workflowEff.1') : score === 5 ? t('survey.ratings.workflowEff.5') : ""}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-3">
              <Label>{t('survey.questions.toolEff')}</Label>
              <RadioGroup value={toolEff} onValueChange={setToolEff}>
                {[1, 2, 3, 4, 5].map((score) => (
                  <div key={score} className="flex items-center space-x-2">
                    <RadioGroupItem value={score.toString()} id={`tool-${score}`} />
                    <Label htmlFor={`tool-${score}`} className="font-normal">
                      {score} - {score === 1 ? t('survey.ratings.toolEff.1') : score === 5 ? t('survey.ratings.toolEff.5') : ""}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-2">
              <Label htmlFor="comments">{t('survey.questions.comments')}</Label>
              <Textarea
                id="comments"
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder={t('survey.commentsPlaceholder')}
                rows={4}
                maxLength={5000}
              />
              <p className="text-xs text-muted-foreground">
                {comments.length}/5000 {t('survey.charactersLabel')}
              </p>
            </div>

            <Button type="submit" className="w-full" disabled={submitting || isRetrying}>
              {isRetrying 
                ? t('survey.retrying') 
                : submitting 
                  ? t('survey.submitting') 
                  : t('survey.submitButton')
              }
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Survey;
