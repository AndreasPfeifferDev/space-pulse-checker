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
}

interface UserWithRoles extends UserProfile {
  roles: string[];
}

export const UserManagement = () => {
  const [users, setUsers] = useState<UserWithRoles[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    // Load teams
    const { data: teamsData } = await supabase
      .from("teams")
      .select("*")
      .order("name");

    setTeams(teamsData || []);

    // Load users with their teams
    const { data: usersData, error } = await supabase
      .from("profiles")
      .select(`
        id,
        email,
        team_id,
        teams(name)
      `)
      .order("email");

    if (error) {
      toast({
        title: "Fehler",
        description: "Benutzer konnten nicht geladen werden",
        variant: "destructive",
      });
      return;
    }

    // Load roles separately for each user
    const usersWithRoles: UserWithRoles[] = [];
    for (const user of usersData || []) {
      const { data: rolesData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id);

      usersWithRoles.push({
        ...user,
        roles: rolesData?.map(r => r.role) || []
      });
    }

    setUsers(usersWithRoles);
  };

  const handleTeamChange = async (userId: string, teamId: string | null) => {
    setLoading(true);
    const { error } = await supabase
      .from("profiles")
      .update({ team_id: teamId })
      .eq("id", userId);

    if (error) {
      toast({
        title: "Fehler",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Erfolg",
        description: "Team-Zuordnung wurde aktualisiert",
      });
      loadData();
    }
    setLoading(false);
  };

  const handleRoleToggle = async (userId: string, role: "admin" | "user") => {
    setLoading(true);
    
    const user = users.find(u => u.id === userId);
    const hasRole = user?.roles.includes(role);

    if (hasRole) {
      // Remove role
      const { error } = await supabase
        .from("user_roles")
        .delete()
        .eq("user_id", userId)
        .eq("role", role);

      if (error) {
        toast({
          title: "Fehler",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Erfolg",
          description: "Rolle wurde entfernt",
        });
        loadData();
      }
    } else {
      // Add role
      const { error } = await supabase
        .from("user_roles")
        .insert({ user_id: userId, role });

      if (error) {
        toast({
          title: "Fehler",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Erfolg",
          description: "Rolle wurde hinzugefügt",
        });
        loadData();
      }
    }
    setLoading(false);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Benutzerverwaltung</CardTitle>
        <CardDescription>Verwalten Sie Team-Zuordnungen und Rollen</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {users.map((user) => {
            const isAdmin = user.roles.includes("admin");
            
            return (
              <div key={user.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{user.email}</h3>
                    {isAdmin && <Badge variant="secondary">Admin</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Team: {user.teams ? (user.teams as any).name : "Kein Team"}
                  </p>
                </div>
                <div className="flex gap-4 items-center">
                  <div className="w-48">
                    <Select
                      value={user.team_id || "none"}
                      onValueChange={(value) => 
                        handleTeamChange(user.id, value === "none" ? null : value)
                      }
                      disabled={loading}
                    >
                      <SelectTrigger>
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
                  </div>
                  <Button
                    variant={isAdmin ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleRoleToggle(user.id, "admin")}
                    disabled={loading}
                  >
                    {isAdmin ? "Admin entfernen" : "Admin machen"}
                  </Button>
                </div>
              </div>
            );
          })}
          {users.length === 0 && (
            <p className="text-center text-muted-foreground py-8">Keine Benutzer vorhanden</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
