import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import Navigation from "@/components/Navigation";

const Account = () => {
  const [email, setEmail] = useState("");
  const [teamName, setTeamName] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const loadUserData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setEmail(user.email || "");
        
        // Fetch team information
        const { data: profile } = await supabase
          .from('profiles')
          .select('team_id, teams(name)')
          .eq('id', user.id)
          .single();
        
        if (profile?.teams) {
          setTeamName((profile.teams as any).name);
        }
      }
    };
    
    loadUserData();
  }, []);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (newPassword !== confirmPassword) {
      toast({
        title: "Fehler",
        description: "Passwörter stimmen nicht überein",
        variant: "destructive",
      });
      return;
    }

    if (newPassword.length < 6) {
      toast({
        title: "Fehler",
        description: "Passwort muss mindestens 6 Zeichen lang sein",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      toast({
        title: "Erfolg",
        description: "Passwort wurde geändert",
      });
      
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      toast({
        title: "Fehler",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto p-6 max-w-2xl">
      <div className="mb-6">
        <Button variant="outline" onClick={() => navigate("/")}>
          Zurück zur Startseite
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account-Einstellungen</CardTitle>
          <CardDescription>Verwalten Sie Ihre Account-Daten</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>E-Mail</Label>
            <Input value={email} disabled />
          </div>

          <div className="space-y-2">
            <Label>Team</Label>
            <Input value={teamName || "Kein Team zugewiesen"} disabled />
          </div>

          <div className="pt-4 border-t">
            <h3 className="text-lg font-semibold mb-4">Passwort ändern</h3>
            <form onSubmit={handlePasswordChange} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-password">Neues Passwort</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={6}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Passwort bestätigen</Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={6}
              />
            </div>
              <Button type="submit" disabled={loading}>
                {loading ? "Wird gespeichert..." : "Passwort ändern"}
              </Button>
            </form>
          </div>

          <div className="pt-6 border-t">
            <Button variant="destructive" onClick={handleSignOut}>
              Abmelden
            </Button>
          </div>
        </CardContent>
      </Card>
      </div>
    </div>
  );
};

export default Account;
