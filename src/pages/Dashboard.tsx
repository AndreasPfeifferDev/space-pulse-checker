import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

interface Stats {
  satisfaction: number;
  wellbeing: number;
  collaboration: number;
  count: number;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [userStats, setUserStats] = useState<Stats | null>(null);
  const [teamStats, setTeamStats] = useState<Stats | null>(null);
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
        .select('satisfaction_score, wellbeing_score, collaboration_quality')
        .eq('user_id', user.id);

      if (userResponses && userResponses.length > 0) {
        const avgSat = userResponses.reduce((sum, r) => sum + r.satisfaction_score, 0) / userResponses.length;
        const avgWell = userResponses.reduce((sum, r) => sum + r.wellbeing_score, 0) / userResponses.length;
        const avgColl = userResponses.reduce((sum, r) => sum + r.collaboration_quality, 0) / userResponses.length;
        
        setUserStats({
          satisfaction: Math.round(avgSat * 10) / 10,
          wellbeing: Math.round(avgWell * 10) / 10,
          collaboration: Math.round(avgColl * 10) / 10,
          count: userResponses.length,
        });
      }

      // Get team aggregates
      const { data: teamResponses } = await supabase
        .from('survey_responses')
        .select('satisfaction_score, wellbeing_score, collaboration_quality')
        .eq('team_id', profile.team_id);

      if (teamResponses && teamResponses.length > 0) {
        const avgSat = teamResponses.reduce((sum, r) => sum + r.satisfaction_score, 0) / teamResponses.length;
        const avgWell = teamResponses.reduce((sum, r) => sum + r.wellbeing_score, 0) / teamResponses.length;
        const avgColl = teamResponses.reduce((sum, r) => sum + r.collaboration_quality, 0) / teamResponses.length;
        
        setTeamStats({
          satisfaction: Math.round(avgSat * 10) / 10,
          wellbeing: Math.round(avgWell * 10) / 10,
          collaboration: Math.round(avgColl * 10) / 10,
          count: teamResponses.length,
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
    </div>
  );
};

export default Dashboard;
