import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Download, MessageSquare } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Team {
  id: string;
  name: string;
}

interface SurveyResponse {
  id: string;
  sprint_date: string;
  team_id: string;
  user_id: string | null;
  link_token: string | null;
  comments: string | null;
  satisfaction_score: number;
  wellbeing_score: number;
  collaboration_quality: number;
  teams: { name: string } | null;
}

const SurveyFeedback = () => {
  const [responses, setResponses] = useState<SurveyResponse[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTeam, setSelectedTeam] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [showOnlyComments, setShowOnlyComments] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [responsesResult, teamsResult, profilesResult] = await Promise.all([
        supabase
          .from('survey_responses')
          .select('*, teams!fk_survey_responses_team(name)')
          .order('sprint_date', { ascending: false }),
        supabase.from('teams').select('id, name').order('name'),
        supabase.from('profiles').select('id, email'),
      ]);

      if (responsesResult.error) throw responsesResult.error;
      if (teamsResult.error) throw teamsResult.error;
      if (profilesResult.error) throw profilesResult.error;

      const responsesWithProfiles = (responsesResult.data || []).map(response => ({
        ...response,
        profile_email: response.user_id 
          ? profilesResult.data?.find(p => p.id === response.user_id)?.email 
          : null
      }));

      setResponses(responsesWithProfiles as any);
      setTeams(teamsResult.data || []);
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

  const filteredResponses = responses.filter((response: any) => {
    const matchesTeam = selectedTeam === "all" || response.team_id === selectedTeam;
    const matchesSearch = !searchTerm || 
      (response.comments?.toLowerCase().includes(searchTerm.toLowerCase()) ||
       response.profile_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
       response.teams?.name.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesComments = !showOnlyComments || (response.comments && response.comments.trim().length > 0);
    
    return matchesTeam && matchesSearch && matchesComments;
  });

  const exportToCSV = () => {
    const headers = ["Datum", "Team", "Benutzer", "Zufriedenheit", "Wohlbefinden", "Kollaboration", "Kommentar"];
    const csvData = filteredResponses.map((r: any) => [
      new Date(r.sprint_date).toLocaleDateString('de-DE'),
      r.teams?.name || "Unbekannt",
      r.profile_email || "Anonym",
      r.satisfaction_score,
      r.wellbeing_score,
      r.collaboration_quality,
      r.comments || ""
    ]);

    const csvContent = [
      headers.join(";"),
      ...csvData.map(row => row.map(cell => `"${cell}"`).join(";"))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `umfrage-feedback-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
      title: "Erfolg",
      description: "CSV-Export wurde heruntergeladen",
    });
  };

  const getSentimentColor = (satisfaction: number, wellbeing: number) => {
    const avg = (satisfaction + wellbeing) / 2;
    if (avg >= 4) return "default";
    if (avg >= 3) return "secondary";
    return "destructive";
  };

  if (loading) {
    return <div>Lädt...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Umfrage-Feedback</CardTitle>
            <CardDescription>Kommentare und Rückmeldungen aus den Umfragen</CardDescription>
          </div>
          <Button onClick={exportToCSV} variant="outline">
            <Download className="mr-2 h-4 w-4" />
            CSV Export
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4 mb-6">
          <div className="flex gap-4 flex-wrap">
            <Select value={selectedTeam} onValueChange={setSelectedTeam}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="Team auswählen" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alle Teams</SelectItem>
                {teams.map((team) => (
                  <SelectItem key={team.id} value={team.id}>
                    {team.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              placeholder="Suche in Kommentaren..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full sm:max-w-xs"
            />

            <Button
              variant={showOnlyComments ? "default" : "outline"}
              onClick={() => setShowOnlyComments(!showOnlyComments)}
              className="w-full sm:w-auto"
            >
              <MessageSquare className="mr-2 h-4 w-4" />
              <span className="whitespace-nowrap">Nur mit Kommentaren</span>
            </Button>
          </div>
          
          <p className="text-sm text-muted-foreground">
            {filteredResponses.length} {filteredResponses.length === 1 ? "Eintrag" : "Einträge"} gefunden
          </p>
        </div>

        <ScrollArea className="h-[600px]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Datum</TableHead>
                <TableHead>Team</TableHead>
                <TableHead>Benutzer</TableHead>
                <TableHead>Scores</TableHead>
                <TableHead>Kommentar</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredResponses.map((response: any) => (
                <TableRow key={response.id}>
                  <TableCell>
                    {new Date(response.sprint_date).toLocaleDateString('de-DE')}
                  </TableCell>
                  <TableCell>{response.teams?.name || "Unbekannt"}</TableCell>
                  <TableCell>
                    {response.profile_email || (
                      <span className="text-muted-foreground italic">Anonym</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Badge variant={getSentimentColor(response.satisfaction_score, response.wellbeing_score)}>
                        Z: {response.satisfaction_score}
                      </Badge>
                      <Badge variant={getSentimentColor(response.satisfaction_score, response.wellbeing_score)}>
                        W: {response.wellbeing_score}
                      </Badge>
                      <Badge variant="outline">
                        K: {response.collaboration_quality}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-md">
                    {response.comments ? (
                      <p className="text-sm">{response.comments}</p>
                    ) : (
                      <span className="text-muted-foreground italic text-sm">Kein Kommentar</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {filteredResponses.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                    Keine Einträge gefunden
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

export default SurveyFeedback;
