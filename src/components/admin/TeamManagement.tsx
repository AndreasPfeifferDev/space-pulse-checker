import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Pencil, Trash2, Plus } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface Team {
  id: string;
  name: string;
  created_at: string;
}

export const TeamManagement = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [newTeamName, setNewTeamName] = useState("");
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [editedName, setEditedName] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadTeams();
  }, []);

  const loadTeams = async () => {
    const { data, error } = await supabase
      .from("teams")
      .select("*")
      .order("name");

    if (error) {
      toast({
        title: "Fehler",
        description: "Teams konnten nicht geladen werden",
        variant: "destructive",
      });
      return;
    }

    setTeams(data || []);
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;

    setLoading(true);
    const { error } = await supabase
      .from("teams")
      .insert({ name: newTeamName.trim() });

    if (error) {
      toast({
        title: "Fehler",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Erfolg",
        description: "Team wurde erstellt",
      });
      setNewTeamName("");
      loadTeams();
    }
    setLoading(false);
  };

  const handleUpdateTeam = async () => {
    if (!editingTeam || !editedName.trim()) return;

    setLoading(true);
    const { error } = await supabase
      .from("teams")
      .update({ name: editedName.trim() })
      .eq("id", editingTeam.id);

    if (error) {
      toast({
        title: "Fehler",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Erfolg",
        description: "Team wurde aktualisiert",
      });
      setEditingTeam(null);
      setEditedName("");
      loadTeams();
    }
    setLoading(false);
  };

  const handleDeleteTeam = async (teamId: string) => {
    setLoading(true);
    const { error } = await supabase
      .from("teams")
      .delete()
      .eq("id", teamId);

    if (error) {
      toast({
        title: "Fehler",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Erfolg",
        description: "Team wurde gelöscht",
      });
      loadTeams();
    }
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Neues Team erstellen</CardTitle>
          <CardDescription>Fügen Sie ein neues Team hinzu</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateTeam} className="flex gap-4">
            <div className="flex-1">
              <Label htmlFor="team-name">Team-Name</Label>
              <Input
                id="team-name"
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                placeholder="z.B. Development Team"
                required
              />
            </div>
            <Button type="submit" disabled={loading} className="self-end">
              <Plus className="mr-2 h-4 w-4" />
              Erstellen
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Bestehende Teams</CardTitle>
          <CardDescription>Verwalten Sie alle Teams</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {teams.map((team) => (
              <div key={team.id} className="flex items-center justify-between p-4 border rounded-lg">
                {editingTeam?.id === team.id ? (
                  <div className="flex-1 flex gap-4 items-center">
                    <Input
                      value={editedName}
                      onChange={(e) => setEditedName(e.target.value)}
                      className="flex-1"
                    />
                    <Button onClick={handleUpdateTeam} disabled={loading}>
                      Speichern
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setEditingTeam(null);
                        setEditedName("");
                      }}
                    >
                      Abbrechen
                    </Button>
                  </div>
                ) : (
                  <>
                    <div>
                      <h3 className="font-semibold">{team.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        Erstellt: {new Date(team.created_at).toLocaleDateString("de-DE")}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => {
                          setEditingTeam(team);
                          setEditedName(team.name);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="destructive" size="icon">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Team löschen?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Sind Sie sicher, dass Sie das Team "{team.name}" löschen möchten? Diese Aktion kann nicht rückgängig gemacht werden.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteTeam(team.id)}>
                              Löschen
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </>
                )}
              </div>
            ))}
            {teams.length === 0 && (
              <p className="text-center text-muted-foreground py-8">Keine Teams vorhanden</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
