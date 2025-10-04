import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

interface Team {
  id: string;
  name: string;
  created_at: string;
}

const TeamManagement = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [teamName, setTeamName] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    loadTeams();
  }, []);

  const loadTeams = async () => {
    try {
      const { data, error } = await supabase
        .from('teams')
        .select('*')
        .order('name');

      if (error) throw error;
      setTeams(data || []);
    } catch (error: any) {
      toast({
        title: "Fehler",
        description: "Teams konnten nicht geladen werden",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!teamName.trim()) {
      toast({
        title: "Fehler",
        description: "Bitte geben Sie einen Team-Namen ein",
        variant: "destructive",
      });
      return;
    }

    try {
      if (editingTeam) {
        const { error } = await supabase
          .from('teams')
          .update({ name: teamName })
          .eq('id', editingTeam.id);

        if (error) throw error;
        toast({
          title: "Erfolg",
          description: "Team wurde aktualisiert",
        });
      } else {
        const { error } = await supabase
          .from('teams')
          .insert({ name: teamName });

        if (error) throw error;
        toast({
          title: "Erfolg",
          description: "Team wurde erstellt",
        });
      }

      setDialogOpen(false);
      setTeamName("");
      setEditingTeam(null);
      loadTeams();
    } catch (error: any) {
      toast({
        title: "Fehler",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (teamId: string) => {
    if (!confirm("Möchten Sie dieses Team wirklich löschen?")) return;

    try {
      const { error } = await supabase
        .from('teams')
        .delete()
        .eq('id', teamId);

      if (error) throw error;

      toast({
        title: "Erfolg",
        description: "Team wurde gelöscht",
      });
      loadTeams();
    } catch (error: any) {
      toast({
        title: "Fehler",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const openDialog = (team?: Team) => {
    if (team) {
      setEditingTeam(team);
      setTeamName(team.name);
    } else {
      setEditingTeam(null);
      setTeamName("");
    }
    setDialogOpen(true);
  };

  if (loading) {
    return <div>Lädt...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle>Team-Verwaltung</CardTitle>
            <CardDescription>Teams erstellen und verwalten</CardDescription>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => openDialog()} className="w-full sm:w-auto">
                <Plus className="mr-2 h-4 w-4" />
                Neues Team
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingTeam ? "Team bearbeiten" : "Neues Team erstellen"}
                </DialogTitle>
                <DialogDescription>
                  Geben Sie einen Namen für das Team ein
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="team-name">Team-Name</Label>
                  <Input
                    id="team-name"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="z.B. Development Team"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDialogOpen(false)}>
                  Abbrechen
                </Button>
                <Button onClick={handleSave}>Speichern</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {teams.map((team) => (
            <div
              key={team.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 border rounded-lg"
            >
              <div className="flex-1">
                <h3 className="font-semibold">{team.name}</h3>
                <p className="text-sm text-muted-foreground">
                  Erstellt am {new Date(team.created_at).toLocaleDateString('de-DE')}
                </p>
              </div>
              <div className="flex gap-2 w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openDialog(team)}
                  className="flex-1 sm:flex-none"
                >
                  <Pencil className="h-4 w-4 sm:mr-0" />
                  <span className="ml-2 sm:hidden">Bearbeiten</span>
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDelete(team.id)}
                  className="flex-1 sm:flex-none"
                >
                  <Trash2 className="h-4 w-4 sm:mr-0" />
                  <span className="ml-2 sm:hidden">Löschen</span>
                </Button>
              </div>
            </div>
          ))}
          {teams.length === 0 && (
            <p className="text-center text-muted-foreground py-8">
              Keine Teams vorhanden
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default TeamManagement;
