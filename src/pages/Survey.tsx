import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Slider } from "@/components/ui/slider";

const Survey = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [teamId, setTeamId] = useState<string | null>(null);
  const [teamName, setTeamName] = useState<string>("");
  const [satisfactionScore, setSatisfactionScore] = useState([3]);
  const [wellbeingScore, setWellbeingScore] = useState([3]);
  const [collaborationQuality, setCollaborationQuality] = useState([3]);
  const [comments, setComments] = useState("");
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
    };
    
    checkAuth();
    
    if (token) {
      validateToken();
    } else {
      loadUserTeam();
    }
  }, [token]);

  const validateToken = async () => {
    try {
      const { data, error } = await supabase
        .from('anonymous_links')
        .select('team_id, is_active, teams(name)')
        .eq('link_token', token!)
        .eq('is_active', true)
        .maybeSingle();

      if (error) throw error;
      
      if (!data) {
        toast({
          title: "Ungültiger Link",
          description: "Dieser Umfrage-Link ist nicht gültig oder wurde deaktiviert",
          variant: "destructive",
        });
        navigate("/");
        return;
      }

      setTeamId(data.team_id);
      setTeamName((data.teams as any).name);
    } catch (error: any) {
      toast({
        title: "Fehler",
        description: error.message,
        variant: "destructive",
      });
      navigate("/");
    } finally {
      setLoading(false);
    }
  };

  const loadUserTeam = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        navigate("/auth");
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('team_id, teams(name)')
        .eq('id', user.id)
        .single();

      if (error) throw error;
      
      if (!data.team_id) {
        toast({
          title: "Kein Team",
          description: "Sie sind keinem Team zugeordnet",
          variant: "destructive",
        });
        navigate("/");
        return;
      }

      setTeamId(data.team_id);
      setTeamName((data.teams as any).name);
    } catch (error: any) {
      toast({
        title: "Fehler",
        description: error.message,
        variant: "destructive",
      });
      navigate("/");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!teamId) return;

    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('survey_responses')
        .insert({
          team_id: teamId,
          user_id: user?.id || null,
          link_token: token || null,
          satisfaction_score: satisfactionScore[0],
          wellbeing_score: wellbeingScore[0],
          collaboration_quality: collaborationQuality[0],
          comments: comments || null,
        });

      if (error) throw error;

      toast({
        title: "Erfolg",
        description: "Ihre Antworten wurden gespeichert",
      });
      
      if (user) {
        navigate("/dashboard");
      } else {
        navigate("/");
      }
    } catch (error: any) {
      toast({
        title: "Fehler",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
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
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>SPACE Metrics Umfrage</CardTitle>
          <CardDescription>
            Team: {teamName} - Ihre Meinung ist wichtig
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label>
                Zufriedenheit (1 = sehr unzufrieden, 5 = sehr zufrieden)
              </Label>
              <div className="flex items-center gap-4">
                <Slider
                  value={satisfactionScore}
                  onValueChange={setSatisfactionScore}
                  min={1}
                  max={5}
                  step={1}
                  className="flex-1"
                />
                <span className="text-2xl font-bold w-8 text-center">
                  {satisfactionScore[0]}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label>
                Wohlbefinden (1 = sehr schlecht, 5 = sehr gut)
              </Label>
              <div className="flex items-center gap-4">
                <Slider
                  value={wellbeingScore}
                  onValueChange={setWellbeingScore}
                  min={1}
                  max={5}
                  step={1}
                  className="flex-1"
                />
                <span className="text-2xl font-bold w-8 text-center">
                  {wellbeingScore[0]}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label>
                Zusammenarbeitsqualität (1 = sehr schlecht, 5 = sehr gut)
              </Label>
              <div className="flex items-center gap-4">
                <Slider
                  value={collaborationQuality}
                  onValueChange={setCollaborationQuality}
                  min={1}
                  max={5}
                  step={1}
                  className="flex-1"
                />
                <span className="text-2xl font-bold w-8 text-center">
                  {collaborationQuality[0]}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="comments">
                Kommentare (optional)
              </Label>
              <Textarea
                id="comments"
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Teilen Sie Ihre Gedanken..."
                rows={4}
              />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Wird gespeichert..." : "Absenden"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Survey;
