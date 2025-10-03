import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Copy, Plus, Trash2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";

interface Team {
  id: string;
  name: string;
}

interface AnonymousLink {
  id: string;
  team_id: string;
  link_token: string;
  created_at: string;
  is_active: boolean;
  teams: { name: string };
}

const SurveyLinks = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [links, setLinks] = useState<AnonymousLink[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [teamsResult, linksResult] = await Promise.all([
        supabase.from('teams').select('id, name').order('name'),
        supabase.from('anonymous_links').select('*, teams(name)').eq('is_active', true),
      ]);

      if (teamsResult.error) throw teamsResult.error;
      if (linksResult.error) throw linksResult.error;

      setTeams(teamsResult.data || []);
      setLinks(linksResult.data || []);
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

  const generateLink = async () => {
    if (!selectedTeam) {
      toast({
        title: "Fehler",
        description: "Bitte wählen Sie ein Team aus",
        variant: "destructive",
      });
      return;
    }

    try {
      const token = crypto.randomUUID();
      const { error } = await supabase
        .from('anonymous_links')
        .insert({
          team_id: selectedTeam,
          link_token: token,
        });

      if (error) throw error;

      toast({
        title: "Erfolg",
        description: "Anonymer Link wurde erstellt",
      });
      loadData();
      setSelectedTeam("");
    } catch (error: any) {
      toast({
        title: "Fehler",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const copyLink = (token: string) => {
    const url = `${window.location.origin}/survey/${token}`;
    navigator.clipboard.writeText(url);
    toast({
      title: "Kopiert",
      description: "Link wurde in die Zwischenablage kopiert",
    });
  };

  const deactivateLink = async (linkId: string) => {
    if (!confirm("Möchten Sie diesen Link wirklich deaktivieren?")) return;

    try {
      const { error } = await supabase
        .from('anonymous_links')
        .update({ is_active: false })
        .eq('id', linkId);

      if (error) throw error;

      toast({
        title: "Erfolg",
        description: "Link wurde deaktiviert",
      });
      loadData();
    } catch (error: any) {
      toast({
        title: "Fehler",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return <div>Lädt...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Anonyme Umfrage-Links</CardTitle>
        <CardDescription>Generieren Sie anonyme Links für Team-Umfragen</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex gap-2">
          <Select value={selectedTeam} onValueChange={setSelectedTeam}>
            <SelectTrigger className="flex-1">
              <SelectValue placeholder="Team auswählen" />
            </SelectTrigger>
            <SelectContent>
              {teams.map((team) => (
                <SelectItem key={team.id} value={team.id}>
                  {team.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={generateLink}>
            <Plus className="mr-2 h-4 w-4" />
            Link generieren
          </Button>
        </div>

        <div className="space-y-4">
          {links.map((link) => (
            <div
              key={link.id}
              className="flex items-center justify-between p-4 border rounded-lg"
            >
              <div className="flex-1">
                <h3 className="font-semibold">{(link.teams as any).name}</h3>
                <Input
                  readOnly
                  value={`${window.location.origin}/survey/${link.link_token}`}
                  className="mt-2 font-mono text-sm"
                />
                <p className="text-sm text-muted-foreground mt-1">
                  Erstellt am {new Date(link.created_at).toLocaleDateString('de-DE')}
                </p>
              </div>
              <div className="flex gap-2 ml-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyLink(link.link_token)}
                >
                  <Copy className="h-4 w-4" />
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => deactivateLink(link.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
          {links.length === 0 && (
            <p className="text-center text-muted-foreground py-8">
              Keine aktiven Links vorhanden
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default SurveyLinks;
