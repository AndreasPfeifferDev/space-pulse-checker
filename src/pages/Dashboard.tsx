import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface SurveyStats {
  avgSatisfaction: number;
  avgWellbeing: number;
  avgCollaboration: number;
  responseCount: number;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [teamName, setTeamName] = useState<string>("");
  const [personalStats, setPersonalStats] = useState<SurveyStats | null>(null);
  const [teamStats, setTeamStats] = useState<SurveyStats | null>(null);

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

      const { data: profile } = await supabase
        .from('profiles')
        .select('team_id, teams(name)')
        .eq('id', user.id)
        .single();

      if (!profile?.team_id) {
        setLoading(false);
        return;
      }

      setTeamName((profile.teams as any)?.name || "");

      // Load personal stats
      const { data: personalData } = await supabase
        .from('survey_responses')
        .select('satisfaction_score, wellbeing_score, collaboration_quality')
        .eq('user_id', user.id);

      if (personalData && personalData.length > 0) {
        const avgSatisfaction = personalData.reduce((sum, r) => sum + r.satisfaction_score, 0) / personalData.length;
        const avgWellbeing = personalData.reduce((sum, r) => sum + r.wellbeing_score, 0) / personalData.length;
        const avgCollaboration = personalData.reduce((sum, r) => sum + r.collaboration_quality, 0) / personalData.length;
        
        setPersonalStats({
          avgSatisfaction: Math.round(avgSatisfaction * 10) / 10,
          avgWellbeing: Math.round(avgWellbeing * 10) / 10,
          avgCollaboration: Math.round(avgCollaboration * 10) / 10,
          responseCount: personalData.length,
        });
      }

      // Load team stats
      const { data: teamData } = await supabase
        .from('survey_responses')
        .select('satisfaction_score, wellbeing_score, collaboration_quality')
        .eq('team_id', profile.team_id);

      if (teamData && teamData.length > 0) {
        const avgSatisfaction = teamData.reduce((sum, r) => sum + r.satisfaction_score, 0) / teamData.length;
        const avgWellbeing = teamData.reduce((sum, r) => sum + r.wellbeing_score, 0) / teamData.length;
        const avgCollaboration = teamData.reduce((sum, r) => sum + r.collaboration_quality, 0) / teamData.length;
        
        setTeamStats({
          avgSatisfaction: Math.round(avgSatisfaction * 10) / 10,
          avgWellbeing: Math.round(avgWellbeing * 10) / 10,
          avgCollaboration: Math.round(avgCollaboration * 10) / 10,
          responseCount: teamData.length,
        });
      }
    } catch (error: any) {
      console.error("Error loading dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, max = 5 }: { title: string; value: number; max?: number }) => (
    <Card>
      <CardHeader className="pb-2">
        <CardDescription>{title}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold">
          {value.toFixed(1)} / {max}
        </div>
      </CardContent>
    </Card>
  );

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
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Team: {teamName}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate("/survey")}>
            Neue Umfrage
          </Button>
          <Button variant="outline" onClick={() => navigate("/")}>
            Zurück
          </Button>
        </div>
      </div>

      <Tabs defaultValue="personal" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="personal">Meine Werte</TabsTrigger>
          <TabsTrigger value="team">Team-Durchschnitt</TabsTrigger>
        </TabsList>

        <TabsContent value="personal" className="mt-6">
          {personalStats ? (
            <div className="grid gap-4 md:grid-cols-3">
              <StatCard title="Zufriedenheit" value={personalStats.avgSatisfaction} />
              <StatCard title="Wohlbefinden" value={personalStats.avgWellbeing} />
              <StatCard title="Zusammenarbeit" value={personalStats.avgCollaboration} />
              <Card className="md:col-span-3">
                <CardHeader>
                  <CardTitle>Statistik</CardTitle>
                </CardHeader>
                <CardContent>
                  <p>Anzahl Ihrer Antworten: {personalStats.responseCount}</p>
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card>
              <CardContent className="py-8">
                <p className="text-center text-muted-foreground">
                  Noch keine persönlichen Daten vorhanden. Füllen Sie die Umfrage aus!
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="team" className="mt-6">
          {teamStats ? (
            <div className="grid gap-4 md:grid-cols-3">
              <StatCard title="Zufriedenheit" value={teamStats.avgSatisfaction} />
              <StatCard title="Wohlbefinden" value={teamStats.avgWellbeing} />
              <StatCard title="Zusammenarbeit" value={teamStats.avgCollaboration} />
              <Card className="md:col-span-3">
                <CardHeader>
                  <CardTitle>Team-Statistik</CardTitle>
                </CardHeader>
                <CardContent>
                  <p>Anzahl Team-Antworten: {teamStats.responseCount}</p>
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card>
              <CardContent className="py-8">
                <p className="text-center text-muted-foreground">
                  Noch keine Team-Daten vorhanden
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Dashboard;
