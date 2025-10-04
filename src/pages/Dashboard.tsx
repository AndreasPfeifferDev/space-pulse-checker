import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import Navigation from "@/components/Navigation";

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
  const [loading, setLoading] = useState(true);
  const [userStats, setUserStats] = useState<Stats | null>(null);
  const [teamStats, setTeamStats] = useState<Stats | null>(null);
  const [performanceStats, setPerformanceStats] = useState<PerformanceStats | null>(null);
  const [activityStats, setActivityStats] = useState<ActivityStats | null>(null);
  const [teamName, setTeamName] = useState<string>("");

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
        .select('team_id, teams(name)')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.team_id) {
        toast({
          title: "Hinweis",
          description: "Sie sind keinem Team zugeordnet",
        });
        setLoading(false);
        return;
      }

      setTeamName((profile.teams as any)?.name || "");

      // Get user's own responses
      const { data: userResponses } = await supabase
        .from('survey_responses')
        .select('satisfaction_score, wellbeing_score, collaboration_quality, communication_effectiveness, information_accessibility, meeting_efficiency, workflow_efficiency, tool_effectiveness')
        .eq('user_id', user.id);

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

      // Get team aggregates
      const { data: teamResponses } = await supabase
        .from('survey_responses')
        .select('satisfaction_score, wellbeing_score, collaboration_quality, communication_effectiveness, information_accessibility, meeting_efficiency, workflow_efficiency, tool_effectiveness')
        .eq('team_id', profile.team_id);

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

      // Get manual metrics for the team
      const { data: manualMetrics } = await supabase
        .from('manual_metrics')
        .select('*')
        .eq('team_id', profile.team_id);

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
        title: "Fehler",
        description: "Daten konnten nicht geladen werden",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg">Lädt...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate("/survey")}>
            Neue Umfrage ausfüllen
          </Button>
          <Button variant="outline" onClick={() => navigate("/")}>
            Zurück
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Ihre persönlichen Metriken</CardTitle>
            <CardDescription>Durchschnitt Ihrer Antworten</CardDescription>
          </CardHeader>
          <CardContent>
            {userStats ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Zufriedenheit:</span>
                  <span className="text-2xl font-bold">{userStats.satisfaction}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Wohlbefinden:</span>
                  <span className="text-2xl font-bold">{userStats.wellbeing}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Zusammenarbeit:</span>
                  <span className="text-2xl font-bold">{userStats.collaboration}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Kommunikation:</span>
                  <span className="text-2xl font-bold">{userStats.communication}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Info-Zugang:</span>
                  <span className="text-2xl font-bold">{userStats.infoAccess}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Meeting-Effizienz:</span>
                  <span className="text-2xl font-bold">{userStats.meetingEff}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Workflow-Effizienz:</span>
                  <span className="text-2xl font-bold">{userStats.workflowEff}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Tool-Effektivität:</span>
                  <span className="text-2xl font-bold">{userStats.toolEff}/5</span>
                </div>
                <div className="text-sm text-muted-foreground mt-4">
                  Basierend auf {userStats.count} Antwort(en)
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground">
                Noch keine Umfragen ausgefüllt
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Team-Metriken</CardTitle>
            <CardDescription>
              {teamName ? `Durchschnitt für ${teamName}` : "Team-Durchschnitt"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {teamStats ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Zufriedenheit:</span>
                  <span className="text-2xl font-bold">{teamStats.satisfaction}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Wohlbefinden:</span>
                  <span className="text-2xl font-bold">{teamStats.wellbeing}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Zusammenarbeit:</span>
                  <span className="text-2xl font-bold">{teamStats.collaboration}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Kommunikation:</span>
                  <span className="text-2xl font-bold">{teamStats.communication}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Info-Zugang:</span>
                  <span className="text-2xl font-bold">{teamStats.infoAccess}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Meeting-Effizienz:</span>
                  <span className="text-2xl font-bold">{teamStats.meetingEff}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Workflow-Effizienz:</span>
                  <span className="text-2xl font-bold">{teamStats.workflowEff}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Tool-Effektivität:</span>
                  <span className="text-2xl font-bold">{teamStats.toolEff}/5</span>
                </div>
                <div className="text-sm text-muted-foreground mt-4">
                  Basierend auf {teamStats.count} Antwort(en)
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground">
                Noch keine Team-Daten vorhanden
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 mt-6">
        <Card>
          <CardHeader>
            <CardTitle>Performance Metriken</CardTitle>
            <CardDescription>
              {teamName ? `Gesamt für ${teamName}` : "Team-Gesamt"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {performanceStats ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Tasks abgeschlossen:</span>
                  <span className="text-2xl font-bold">{performanceStats.tasksCompleted}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Story Points:</span>
                  <span className="text-2xl font-bold">{performanceStats.storyPoints}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Code-Qualität:</span>
                  <span className="text-2xl font-bold">{performanceStats.codeQuality}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Bugs behoben:</span>
                  <span className="text-2xl font-bold">{performanceStats.bugsFixed}</span>
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground">
                Noch keine Performance-Metriken vorhanden
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Activity Metriken</CardTitle>
            <CardDescription>
              {teamName ? `Gesamt für ${teamName}` : "Team-Gesamt"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {activityStats ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Commits:</span>
                  <span className="text-2xl font-bold">{activityStats.commits}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Pull Requests:</span>
                  <span className="text-2xl font-bold">{activityStats.pullRequests}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Code Reviews:</span>
                  <span className="text-2xl font-bold">{activityStats.codeReviews}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Deployments:</span>
                  <span className="text-2xl font-bold">{activityStats.deployments}</span>
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground">
                Noch keine Activity-Metriken vorhanden
              </p>
            )}
          </CardContent>
        </Card>
      </div>
      </div>
    </div>
  );
};

export default Dashboard;
