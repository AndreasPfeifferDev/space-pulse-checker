import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

interface Team {
  id: string;
  name: string;
}

interface UserProfile {
  id: string;
  email: string;
  team_id: string | null;
  teams: { name: string } | null;
  user_roles: { role: string }[];
}

const UserManagement = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const [profilesResult, rolesResult, teamsResult] = await Promise.all([
        supabase.from('profiles').select('id, email, team_id, teams(name)'),
        supabase.from('user_roles').select('user_id, role'),
        supabase.from('teams').select('id, name').order('name'),
      ]);

      if (profilesResult.error) throw profilesResult.error;
      if (teamsResult.error) throw teamsResult.error;

      const profiles = profilesResult.data || [];
      const roles = rolesResult.data || [];
      
      const usersWithRoles = profiles.map(profile => ({
        ...profile,
        user_roles: roles.filter(r => r.user_id === profile.id).map(r => ({ role: r.role }))
      }));

      setUsers(usersWithRoles);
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

  const handleTeamChange = async (userId: string, teamId: string | null) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ team_id: teamId === "none" ? null : teamId })
        .eq('id', userId);

      if (error) throw error;

      toast({
        title: "Erfolg",
        description: "Team-Zuordnung wurde aktualisiert",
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

  const handleRoleToggle = async (userId: string, role: string, hasRole: boolean) => {
    try {
      if (hasRole) {
        const { error } = await supabase
          .from('user_roles')
          .delete()
          .eq('user_id', userId)
          .eq('role', role as 'admin' | 'user');

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('user_roles')
          .insert({ user_id: userId, role: role as 'admin' | 'user' });

        if (error) throw error;
      }

      toast({
        title: "Erfolg",
        description: "Rolle wurde aktualisiert",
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
        <CardTitle>Benutzer-Verwaltung</CardTitle>
        <CardDescription>Teams und Rollen zuordnen</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {users.map((user) => {
            const isAdmin = user.user_roles.some((r) => r.role === 'admin');
            
            return (
              <div
                key={user.id}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="font-semibold">{user.email}</h3>
                    {isAdmin && <Badge>Admin</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Team: {user.teams ? (user.teams as any).name : "Nicht zugewiesen"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Select
                    value={user.team_id || "none"}
                    onValueChange={(value) => handleTeamChange(user.id, value)}
                  >
                    <SelectTrigger className="w-[200px]">
                      <SelectValue placeholder="Team auswählen" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Kein Team</SelectItem>
                      {teams.map((team) => (
                        <SelectItem key={team.id} value={team.id}>
                          {team.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    variant={isAdmin ? "default" : "outline"}
                    onClick={() => handleRoleToggle(user.id, 'admin', isAdmin)}
                  >
                    {isAdmin ? "Admin entfernen" : "Zu Admin machen"}
                  </Button>
                </div>
              </div>
            );
          })}
          {users.length === 0 && (
            <p className="text-center text-muted-foreground py-8">
              Keine Benutzer vorhanden
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default UserManagement;
