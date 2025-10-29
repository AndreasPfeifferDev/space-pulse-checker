import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import Navigation from "@/components/Navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import SpaceScoreCard from "@/components/dashboard/SpaceScoreCard";
import SpaceScoreChart from "@/components/dashboard/SpaceScoreChart";
import SpaceTrendChart from "@/components/dashboard/SpaceTrendChart";
import RecommendationsList from "@/components/recommendations/RecommendationsList";
import ActionItemBoard from "@/components/sprint/ActionItemBoard";
import CreateActionItemDialog from "@/components/sprint/CreateActionItemDialog";
import { getUserSpaceScores, getTeamSpaceScores, getTeamScoreTrend, SpaceScores } from "@/lib/spaceCalculations";

interface Stats {
  satisfaction: number;
  wellbeing: number;
  collaboration: number;
  communication: number;
  infoAccess: number;
  meetingEff: number;
  workflowEff: number;
  toolEff: number;
  count: number;
}

interface PerformanceStats {
  tasksCompleted: number;
  storyPoints: number;
  codeQuality: number;
  bugsFixed: number;
}

interface ActivityStats {
  commits: number;
  pullRequests: number;
  codeReviews: number;
  deployments: number;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [userStats, setUserStats] = useState<Stats | null>(null);
  const [teamStats, setTeamStats] = useState<Stats | null>(null);
  const [performanceStats, setPerformanceStats] = useState<PerformanceStats | null>(null);
  const [activityStats, setActivityStats] = useState<ActivityStats | null>(null);
  const [teamName, setTeamName] = useState<string>("");
  const [userSpaceScores, setUserSpaceScores] = useState<SpaceScores | null>(null);
  const [teamSpaceScores, setTeamSpaceScores] = useState<SpaceScores | null>(null);
  const [trendData, setTrendData] = useState<any[]>([]);
  const [teamId, setTeamId] = useState<string | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
        return;
      }

      // Get user's team
      const { data: profile } = await supabase
        .from('profiles')
        .select('team_id, teams!fk_profiles_team(name)')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.team_id) {
        toast({
          title: t('dashboard.toast.noTeamTitle'),
          description: t('dashboard.toast.noTeamDescription'),
        });
        setLoading(false);
        return;
      }

      setTeamName((profile.teams as any)?.name || "");
      setTeamId(profile.team_id);

      // Load all data in parallel for maximum performance
      const [
        userScores,
        teamScores,
        trend,
        { data: userResponses },
        { data: teamResponses },
        { data: manualMetrics }
      ] = await Promise.all([
        getUserSpaceScores(user.id),
        getTeamSpaceScores(profile.team_id),
        getTeamScoreTrend(profile.team_id),
        supabase
          .from('survey_responses')
          .select('satisfaction_score, wellbeing_score, collaboration_quality, communication_effectiveness, information_accessibility, meeting_efficiency, workflow_efficiency, tool_effectiveness')
          .eq('user_id', user.id),
        supabase
          .from('survey_responses')
          .select('satisfaction_score, wellbeing_score, collaboration_quality, communication_effectiveness, information_accessibility, meeting_efficiency, workflow_efficiency, tool_effectiveness')
          .eq('team_id', profile.team_id),
        supabase
          .from('manual_metrics')
          .select('*')
          .eq('team_id', profile.team_id)
      ]);

      // Set SPACE scores
      setUserSpaceScores(userScores);
      setTeamSpaceScores(teamScores);
      setTrendData(trend);

      // Process user responses
      if (userResponses && userResponses.length > 0) {
        const avgSat = userResponses.reduce((sum, r) => sum + r.satisfaction_score, 0) / userResponses.length;
        const avgWell = userResponses.reduce((sum, r) => sum + r.wellbeing_score, 0) / userResponses.length;
        const avgColl = userResponses.reduce((sum, r) => sum + r.collaboration_quality, 0) / userResponses.length;
        const avgComm = userResponses.reduce((sum, r) => sum + (r.communication_effectiveness || 0), 0) / userResponses.length;
        const avgInfo = userResponses.reduce((sum, r) => sum + (r.information_accessibility || 0), 0) / userResponses.length;
        const avgMeet = userResponses.reduce((sum, r) => sum + (r.meeting_efficiency || 0), 0) / userResponses.length;
        const avgWork = userResponses.reduce((sum, r) => sum + (r.workflow_efficiency || 0), 0) / userResponses.length;
        const avgTool = userResponses.reduce((sum, r) => sum + (r.tool_effectiveness || 0), 0) / userResponses.length;
        
        setUserStats({
          satisfaction: Math.round(avgSat * 10) / 10,
          wellbeing: Math.round(avgWell * 10) / 10,
          collaboration: Math.round(avgColl * 10) / 10,
          communication: Math.round(avgComm * 10) / 10,
          infoAccess: Math.round(avgInfo * 10) / 10,
          meetingEff: Math.round(avgMeet * 10) / 10,
          workflowEff: Math.round(avgWork * 10) / 10,
          toolEff: Math.round(avgTool * 10) / 10,
          count: userResponses.length,
        });
      }

      // Process team responses
      if (teamResponses && teamResponses.length > 0) {
        const avgSat = teamResponses.reduce((sum, r) => sum + r.satisfaction_score, 0) / teamResponses.length;
        const avgWell = teamResponses.reduce((sum, r) => sum + r.wellbeing_score, 0) / teamResponses.length;
        const avgColl = teamResponses.reduce((sum, r) => sum + r.collaboration_quality, 0) / teamResponses.length;
        const avgComm = teamResponses.reduce((sum, r) => sum + (r.communication_effectiveness || 0), 0) / teamResponses.length;
        const avgInfo = teamResponses.reduce((sum, r) => sum + (r.information_accessibility || 0), 0) / teamResponses.length;
        const avgMeet = teamResponses.reduce((sum, r) => sum + (r.meeting_efficiency || 0), 0) / teamResponses.length;
        const avgWork = teamResponses.reduce((sum, r) => sum + (r.workflow_efficiency || 0), 0) / teamResponses.length;
        const avgTool = teamResponses.reduce((sum, r) => sum + (r.tool_effectiveness || 0), 0) / teamResponses.length;
        
        setTeamStats({
          satisfaction: Math.round(avgSat * 10) / 10,
          wellbeing: Math.round(avgWell * 10) / 10,
          collaboration: Math.round(avgColl * 10) / 10,
          communication: Math.round(avgComm * 10) / 10,
          infoAccess: Math.round(avgInfo * 10) / 10,
          meetingEff: Math.round(avgMeet * 10) / 10,
          workflowEff: Math.round(avgWork * 10) / 10,
          toolEff: Math.round(avgTool * 10) / 10,
          count: teamResponses.length,
        });
      }

      // Process manual metrics

      if (manualMetrics && manualMetrics.length > 0) {
        const totals = manualMetrics.reduce(
          (acc, m) => ({
            tasks: acc.tasks + (m.tasks_completed || 0),
            points: acc.points + (m.story_points_completed || 0),
            quality: acc.quality + (m.code_quality_score || 0),
            bugs: acc.bugs + (m.bugs_fixed || 0),
            commits: acc.commits + (m.commits_count || 0),
            prs: acc.prs + (m.pull_requests_count || 0),
            reviews: acc.reviews + (m.code_reviews_count || 0),
            deploys: acc.deploys + (m.deployments_count || 0),
          }),
          { tasks: 0, points: 0, quality: 0, bugs: 0, commits: 0, prs: 0, reviews: 0, deploys: 0 }
        );

        const qualityCount = manualMetrics.filter(m => m.code_quality_score).length;

        setPerformanceStats({
          tasksCompleted: totals.tasks,
          storyPoints: totals.points,
          codeQuality: qualityCount > 0 ? Math.round((totals.quality / qualityCount) * 10) / 10 : 0,
          bugsFixed: totals.bugs,
        });

        setActivityStats({
          commits: totals.commits,
          pullRequests: totals.prs,
          codeReviews: totals.reviews,
          deployments: totals.deploys,
        });
      }
    } catch (error: any) {
      toast({
        title: t('dashboard.toast.errorTitle'),
        description: t('dashboard.toast.errorDescription'),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto p-6 pt-20 max-w-7xl">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h1 className="text-2xl sm:text-3xl font-bold">{t('dashboard.title')}</h1>
          <div className="flex flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => navigate("/survey")} className="w-full sm:w-auto">
              {t('dashboard.newSurvey')}
            </Button>
            <Button variant="outline" onClick={() => navigate("/")} className="w-full sm:w-auto">
              {t('dashboard.back')}
            </Button>
          </div>
        </div>

        <Tabs defaultValue="space" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            <TabsTrigger value="space" className="text-xs sm:text-sm">{t('dashboard.tabs.space')}</TabsTrigger>
            <TabsTrigger value="recommendations" className="text-xs sm:text-sm">{t('dashboard.tabs.recommendations')}</TabsTrigger>
            <TabsTrigger value="tasks" className="text-xs sm:text-sm">{t('dashboard.tabs.tasks')}</TabsTrigger>
            <TabsTrigger value="details" className="text-xs sm:text-sm">{t('dashboard.tabs.details')}</TabsTrigger>
            <TabsTrigger value="trends" className="text-xs sm:text-sm">{t('dashboard.tabs.trends')}</TabsTrigger>
          </TabsList>

          <TabsContent value="space" className="space-y-6">
            {userSpaceScores && (
              <>
                <h2 className="text-2xl font-semibold">{t('dashboard.userScores')}</h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  <SpaceScoreCard dimension={userSpaceScores.satisfaction} showTrend />
                  <SpaceScoreCard dimension={userSpaceScores.performance} showTrend />
                  <SpaceScoreCard dimension={userSpaceScores.activity} showTrend />
                  <SpaceScoreCard dimension={userSpaceScores.communication} showTrend />
                  <SpaceScoreCard dimension={userSpaceScores.efficiency} showTrend />
                </div>
                <SpaceScoreChart scores={userSpaceScores} title={t('dashboard.userDimensions')} description={t('dashboard.personalOverview')} />
              </>
            )}

            {teamSpaceScores && (
              <>
                <h2 className="text-2xl font-semibold mt-8">{t('dashboard.teamScores')}</h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  <SpaceScoreCard dimension={teamSpaceScores.satisfaction} showTrend />
                  <SpaceScoreCard dimension={teamSpaceScores.performance} showTrend />
                  <SpaceScoreCard dimension={teamSpaceScores.activity} showTrend />
                  <SpaceScoreCard dimension={teamSpaceScores.communication} showTrend />
                  <SpaceScoreCard dimension={teamSpaceScores.efficiency} showTrend />
                </div>
                <SpaceScoreChart 
                  scores={teamSpaceScores} 
                  title={`${t('dashboard.teamDimensions')}${teamName ? ` - ${teamName}` : ''}`}
                  description={t('dashboard.teamOverview')} 
                />
              </>
            )}

            {!userSpaceScores && !teamSpaceScores && (
              <Card>
                <CardContent className="pt-6">
                  <p className="text-center text-muted-foreground">
                    {t('dashboard.noMetricsYet')}
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="recommendations" className="space-y-6">
            {teamSpaceScores && teamId ? (
              <>
                <h2 className="text-2xl font-semibold">{t('dashboard.recommendationsTitle')}</h2>
                <RecommendationsList scores={teamSpaceScores} teamId={teamId} />
              </>
            ) : (
              <Card>
                <CardContent className="pt-6">
                  <p className="text-center text-muted-foreground">
                    {t('dashboard.noRecommendations')}
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="tasks" className="space-y-6">
            {teamId ? (
              <>
                <ActionItemBoard 
                  teamId={teamId} 
                  onCreateNew={() => setShowCreateDialog(true)}
                />
                <CreateActionItemDialog
                  open={showCreateDialog}
                  onOpenChange={setShowCreateDialog}
                  teamId={teamId}
                  onSuccess={() => {
                    // Board will reload automatically
                  }}
                />
              </>
            ) : (
              <Card>
                <CardContent className="pt-6">
                  <p className="text-center text-muted-foreground">
                    {t('dashboard.noTeamAssigned')}
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="details" className="space-y-6">

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t('dashboard.personalMetrics')}</CardTitle>
            <CardDescription>{t('dashboard.averageYourResponses')}</CardDescription>
          </CardHeader>
          <CardContent>
            {userStats ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">{t('dashboard.metrics.satisfaction')}:</span>
                  <span className="text-2xl font-bold">{userStats.satisfaction}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">{t('dashboard.metrics.wellbeing')}:</span>
                  <span className="text-2xl font-bold">{userStats.wellbeing}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">{t('dashboard.metrics.collaboration')}:</span>
                  <span className="text-2xl font-bold">{userStats.collaboration}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">{t('dashboard.metrics.communication')}:</span>
                  <span className="text-2xl font-bold">{userStats.communication}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">{t('dashboard.metrics.infoAccess')}:</span>
                  <span className="text-2xl font-bold">{userStats.infoAccess}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">{t('dashboard.metrics.meetingEff')}:</span>
                  <span className="text-2xl font-bold">{userStats.meetingEff}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">{t('dashboard.metrics.workflowEff')}:</span>
                  <span className="text-2xl font-bold">{userStats.workflowEff}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">{t('dashboard.metrics.toolEff')}:</span>
                  <span className="text-2xl font-bold">{userStats.toolEff}/5</span>
                </div>
                <div className="text-sm text-muted-foreground mt-4">
                  {t('dashboard.basedOnResponses', { count: userStats.count })}
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground">
                {t('dashboard.noSurveysFilled')}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('dashboard.teamMetrics')}</CardTitle>
            <CardDescription>
              {teamName ? t('dashboard.averageForTeam', { teamName }) : t('dashboard.teamAverage')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {teamStats ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">{t('dashboard.metrics.satisfaction')}:</span>
                  <span className="text-2xl font-bold">{teamStats.satisfaction}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">{t('dashboard.metrics.wellbeing')}:</span>
                  <span className="text-2xl font-bold">{teamStats.wellbeing}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">{t('dashboard.metrics.collaboration')}:</span>
                  <span className="text-2xl font-bold">{teamStats.collaboration}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">{t('dashboard.metrics.communication')}:</span>
                  <span className="text-2xl font-bold">{teamStats.communication}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">{t('dashboard.metrics.infoAccess')}:</span>
                  <span className="text-2xl font-bold">{teamStats.infoAccess}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">{t('dashboard.metrics.meetingEff')}:</span>
                  <span className="text-2xl font-bold">{teamStats.meetingEff}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">{t('dashboard.metrics.workflowEff')}:</span>
                  <span className="text-2xl font-bold">{teamStats.workflowEff}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">{t('dashboard.metrics.toolEff')}:</span>
                  <span className="text-2xl font-bold">{teamStats.toolEff}/5</span>
                </div>
                <div className="text-sm text-muted-foreground mt-4">
                  {t('dashboard.basedOnResponses', { count: teamStats.count })}
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground">
                {t('dashboard.noTeamData')}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>{t('dashboard.detailedMetrics.personalMetricsTitle')}</CardTitle>
                  <CardDescription>{t('dashboard.detailedMetrics.personalMetricsDescription')}</CardDescription>
                </CardHeader>
                <CardContent>
                  {userStats ? (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.metrics.satisfaction')}:</span>
                        <span className="text-2xl font-bold">{userStats.satisfaction}/5</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.metrics.wellbeing')}:</span>
                        <span className="text-2xl font-bold">{userStats.wellbeing}/5</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.metrics.collaboration')}:</span>
                        <span className="text-2xl font-bold">{userStats.collaboration}/5</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.metrics.communication')}:</span>
                        <span className="text-2xl font-bold">{userStats.communication}/5</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.metrics.infoAccess')}:</span>
                        <span className="text-2xl font-bold">{userStats.infoAccess}/5</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.metrics.meetingEff')}:</span>
                        <span className="text-2xl font-bold">{userStats.meetingEff}/5</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.metrics.workflowEff')}:</span>
                        <span className="text-2xl font-bold">{userStats.workflowEff}/5</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.metrics.toolEff')}:</span>
                        <span className="text-2xl font-bold">{userStats.toolEff}/5</span>
                      </div>
                      <div className="text-sm text-muted-foreground mt-4">
                        {t('dashboard.basedOnResponses', { count: userStats.count })}
                      </div>
                    </div>
                  ) : (
                    <p className="text-muted-foreground">
                      {t('dashboard.noSurveysFilled')}
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>{t('dashboard.detailedMetrics.teamMetricsTitle')}</CardTitle>
                  <CardDescription>
                    {teamName ? t('dashboard.detailedMetrics.teamMetricsDescriptionWithTeam', { teamName }) : t('dashboard.detailedMetrics.teamMetricsDescription')}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {teamStats ? (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.metrics.satisfaction')}:</span>
                        <span className="text-2xl font-bold">{teamStats.satisfaction}/5</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.metrics.wellbeing')}:</span>
                        <span className="text-2xl font-bold">{teamStats.wellbeing}/5</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.metrics.collaboration')}:</span>
                        <span className="text-2xl font-bold">{teamStats.collaboration}/5</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.metrics.communication')}:</span>
                        <span className="text-2xl font-bold">{teamStats.communication}/5</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.metrics.infoAccess')}:</span>
                        <span className="text-2xl font-bold">{teamStats.infoAccess}/5</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.metrics.meetingEff')}:</span>
                        <span className="text-2xl font-bold">{teamStats.meetingEff}/5</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.metrics.workflowEff')}:</span>
                        <span className="text-2xl font-bold">{teamStats.workflowEff}/5</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.metrics.toolEff')}:</span>
                        <span className="text-2xl font-bold">{teamStats.toolEff}/5</span>
                      </div>
                      <div className="text-sm text-muted-foreground mt-4">
                        {t('dashboard.basedOnResponses', { count: teamStats.count })}
                      </div>
                    </div>
                  ) : (
                    <p className="text-muted-foreground">
                      {t('dashboard.noTeamData')}
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-6 md:grid-cols-2 mt-6">
              <Card>
                <CardHeader>
                  <CardTitle>{t('dashboard.detailedMetrics.performanceMetricsTitle')}</CardTitle>
                  <CardDescription>
                    {teamName ? t('dashboard.detailedMetrics.totalFor', { teamName }) : t('dashboard.detailedMetrics.teamTotal')}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {performanceStats ? (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.detailedMetrics.tasksCompleted')}:</span>
                        <span className="text-2xl font-bold">{performanceStats.tasksCompleted}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.detailedMetrics.storyPoints')}:</span>
                        <span className="text-2xl font-bold">{performanceStats.storyPoints}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.detailedMetrics.codeQuality')}:</span>
                        <span className="text-2xl font-bold">{performanceStats.codeQuality}/5</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.detailedMetrics.bugsFixed')}:</span>
                        <span className="text-2xl font-bold">{performanceStats.bugsFixed}</span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-muted-foreground">
                      {t('dashboard.detailedMetrics.noPerformanceData')}
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>{t('dashboard.detailedMetrics.activityMetricsTitle')}</CardTitle>
                  <CardDescription>
                    {teamName ? t('dashboard.detailedMetrics.totalFor', { teamName }) : t('dashboard.detailedMetrics.teamTotal')}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {activityStats ? (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.detailedMetrics.commits')}:</span>
                        <span className="text-2xl font-bold">{activityStats.commits}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.detailedMetrics.pullRequests')}:</span>
                        <span className="text-2xl font-bold">{activityStats.pullRequests}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.detailedMetrics.codeReviews')}:</span>
                        <span className="text-2xl font-bold">{activityStats.codeReviews}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{t('dashboard.detailedMetrics.deployments')}:</span>
                        <span className="text-2xl font-bold">{activityStats.deployments}</span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-muted-foreground">
                      {t('dashboard.detailedMetrics.noActivityData')}
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="trends" className="space-y-6">
            {trendData.length > 0 ? (
              <SpaceTrendChart 
                data={trendData} 
                title={t('dashboard.trends.title')}
                description={teamName ? t('dashboard.trends.trendFor', { teamName }) : t('dashboard.trends.teamTrend')}
              />
            ) : (
              <Card>
                <CardContent className="pt-6">
                  <p className="text-center text-muted-foreground">
                    {t('dashboard.trends.noDataYet')}
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Dashboard;
