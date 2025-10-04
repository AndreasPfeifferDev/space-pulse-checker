import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import Navigation from "@/components/Navigation";
import { ArrowLeft } from "lucide-react";
import { z } from "zod";

const surveySchema = z.object({
  satisfaction: z.number().int().min(1, { message: "Bitte wählen Sie eine Bewertung" }).max(5),
  wellbeing: z.number().int().min(1, { message: "Bitte wählen Sie eine Bewertung" }).max(5),
  collaboration: z.number().int().min(1, { message: "Bitte wählen Sie eine Bewertung" }).max(5),
  communication: z.number().int().min(1, { message: "Bitte wählen Sie eine Bewertung" }).max(5),
  infoAccess: z.number().int().min(1, { message: "Bitte wählen Sie eine Bewertung" }).max(5),
  meetingEff: z.number().int().min(1, { message: "Bitte wählen Sie eine Bewertung" }).max(5),
  workflowEff: z.number().int().min(1, { message: "Bitte wählen Sie eine Bewertung" }).max(5),
  toolEff: z.number().int().min(1, { message: "Bitte wählen Sie eine Bewertung" }).max(5),
  comments: z.string().max(5000, { message: "Kommentar darf maximal 5000 Zeichen enthalten" }).optional(),
});

const Survey = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [teamId, setTeamId] = useState<string | null>(null);
  const [teamName, setTeamName] = useState<string>("");
  const [user, setUser] = useState<any>(null);
  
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
    const init = async () => {
      // Check if user is logged in
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);

      if (token) {
        // Anonymous survey via link
        const { data: linkData, error } = await supabase
          .from('anonymous_links')
          .select('team_id, is_active, teams(name)')
          .eq('link_token', token)
          .maybeSingle();

        if (error || !linkData || !linkData.is_active) {
          toast({
            title: "Fehler",
            description: "Dieser Link ist ungültig oder abgelaufen",
            variant: "destructive",
          });
          navigate("/");
          return;
        }

        setTeamId(linkData.team_id);
        setTeamName((linkData.teams as any)?.name || "");
      } else if (user) {
        // Authenticated user survey
        const { data: profile } = await supabase
          .from('profiles')
          .select('team_id, teams(name)')
          .eq('id', user.id)
          .maybeSingle();

        if (profile?.team_id) {
          setTeamId(profile.team_id);
          setTeamName((profile.teams as any)?.name || "");
        }
      } else {
        navigate("/auth");
        return;
      }

      setLoading(false);
    };

    init();
  }, [token, navigate, toast]);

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
      const firstError = validation.error.errors[0];
      toast({
        title: "Validierungsfehler",
        description: firstError.message,
        variant: "destructive",
      });
      return;
    }

    if (!teamId) {
      toast({
        title: "Fehler",
        description: "Kein Team zugeordnet",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);

    try {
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

      toast({
        title: "Erfolg",
        description: "Ihre Antworten wurden gespeichert",
      });

      if (user) {
        navigate("/dashboard");
      } else {
        // Show success message for anonymous users
        toast({
          title: "Vielen Dank!",
          description: "Ihre Teilnahme wurde erfolgreich gespeichert",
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
          <CardTitle>SPACE Metrics Umfrage</CardTitle>
          <CardDescription>
            {teamName && `Team: ${teamName} - `}
            Ihre Antworten helfen uns, die Teamproduktivität zu verbessern
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-3">
              <Label>Wie zufrieden sind Sie mit Ihrer Arbeit? (Satisfaction)</Label>
              <RadioGroup value={satisfaction} onValueChange={setSatisfaction}>
                {[1, 2, 3, 4, 5].map((score) => (
                  <div key={score} className="flex items-center space-x-2">
                    <RadioGroupItem value={score.toString()} id={`sat-${score}`} />
                    <Label htmlFor={`sat-${score}`} className="font-normal">
                      {score} - {score === 1 ? "Sehr unzufrieden" : score === 5 ? "Sehr zufrieden" : ""}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-3">
              <Label>Wie würden Sie Ihr Wohlbefinden bewerten? (Well-being)</Label>
              <RadioGroup value={wellbeing} onValueChange={setWellbeing}>
                {[1, 2, 3, 4, 5].map((score) => (
                  <div key={score} className="flex items-center space-x-2">
                    <RadioGroupItem value={score.toString()} id={`well-${score}`} />
                    <Label htmlFor={`well-${score}`} className="font-normal">
                      {score} - {score === 1 ? "Sehr schlecht" : score === 5 ? "Sehr gut" : ""}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-3">
              <Label>Wie bewerten Sie die Zusammenarbeit im Team? (Collaboration)</Label>
              <RadioGroup value={collaboration} onValueChange={setCollaboration}>
                {[1, 2, 3, 4, 5].map((score) => (
                  <div key={score} className="flex items-center space-x-2">
                    <RadioGroupItem value={score.toString()} id={`coll-${score}`} />
                    <Label htmlFor={`coll-${score}`} className="font-normal">
                      {score} - {score === 1 ? "Sehr schlecht" : score === 5 ? "Sehr gut" : ""}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-3">
              <Label>Wie effektiv ist die Kommunikation im Team? (Communication)</Label>
              <RadioGroup value={communication} onValueChange={setCommunication}>
                {[1, 2, 3, 4, 5].map((score) => (
                  <div key={score} className="flex items-center space-x-2">
                    <RadioGroupItem value={score.toString()} id={`comm-${score}`} />
                    <Label htmlFor={`comm-${score}`} className="font-normal">
                      {score} - {score === 1 ? "Sehr ineffektiv" : score === 5 ? "Sehr effektiv" : ""}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-3">
              <Label>Wie zugänglich sind benötigte Informationen? (Information Accessibility)</Label>
              <RadioGroup value={infoAccess} onValueChange={setInfoAccess}>
                {[1, 2, 3, 4, 5].map((score) => (
                  <div key={score} className="flex items-center space-x-2">
                    <RadioGroupItem value={score.toString()} id={`info-${score}`} />
                    <Label htmlFor={`info-${score}`} className="font-normal">
                      {score} - {score === 1 ? "Schwer zugänglich" : score === 5 ? "Leicht zugänglich" : ""}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-3">
              <Label>Wie effizient sind Meetings? (Meeting Efficiency)</Label>
              <RadioGroup value={meetingEff} onValueChange={setMeetingEff}>
                {[1, 2, 3, 4, 5].map((score) => (
                  <div key={score} className="flex items-center space-x-2">
                    <RadioGroupItem value={score.toString()} id={`meet-${score}`} />
                    <Label htmlFor={`meet-${score}`} className="font-normal">
                      {score} - {score === 1 ? "Sehr ineffizient" : score === 5 ? "Sehr effizient" : ""}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-3">
              <Label>Wie effizient sind die Workflows? (Workflow Efficiency)</Label>
              <RadioGroup value={workflowEff} onValueChange={setWorkflowEff}>
                {[1, 2, 3, 4, 5].map((score) => (
                  <div key={score} className="flex items-center space-x-2">
                    <RadioGroupItem value={score.toString()} id={`work-${score}`} />
                    <Label htmlFor={`work-${score}`} className="font-normal">
                      {score} - {score === 1 ? "Sehr ineffizient" : score === 5 ? "Sehr effizient" : ""}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-3">
              <Label>Wie effektiv sind die verwendeten Tools? (Tool Effectiveness)</Label>
              <RadioGroup value={toolEff} onValueChange={setToolEff}>
                {[1, 2, 3, 4, 5].map((score) => (
                  <div key={score} className="flex items-center space-x-2">
                    <RadioGroupItem value={score.toString()} id={`tool-${score}`} />
                    <Label htmlFor={`tool-${score}`} className="font-normal">
                      {score} - {score === 1 ? "Sehr ineffektiv" : score === 5 ? "Sehr effektiv" : ""}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-2">
              <Label htmlFor="comments">Weitere Kommentare (optional)</Label>
              <Textarea
                id="comments"
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Teilen Sie uns Ihre Gedanken mit..."
                rows={4}
                maxLength={5000}
              />
              <p className="text-xs text-muted-foreground">
                {comments.length}/5000 Zeichen
              </p>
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
