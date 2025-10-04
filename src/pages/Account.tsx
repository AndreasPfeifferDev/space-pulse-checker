import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import Navigation from "@/components/Navigation";
import LanguageSwitcher from "@/components/LanguageSwitcher";

const Account = () => {
  const [email, setEmail] = useState("");
  const [teamName, setTeamName] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useTranslation();

  useEffect(() => {
    const loadUserData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setEmail(user.email || "");
        
        // Fetch team information
        const { data: profile } = await supabase
          .from('profiles')
          .select('team_id, teams!fk_profiles_team(name)')
          .eq('id', user.id)
          .maybeSingle();
        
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
        title: t("account.error"),
        description: t("account.passwordError"),
        variant: "destructive",
      });
      return;
    }

    if (newPassword.length < 6) {
      toast({
        title: t("account.error"),
        description: t("account.passwordLengthError"),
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
        title: t("account.success"),
        description: t("account.passwordSuccess"),
      });
      
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      toast({
        title: t("account.error"),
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
      <LanguageSwitcher />
      <div className="container mx-auto p-6 pt-20 max-w-2xl">
      <div className="mb-6">
        <Button variant="outline" onClick={() => navigate("/")}>
          {t("account.backToHome")}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("account.title")}</CardTitle>
          <CardDescription>{t("account.description")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>{t("account.email")}</Label>
            <Input value={email} disabled />
          </div>

          <div className="space-y-2">
            <Label>{t("account.team")}</Label>
            <Input value={teamName || t("account.noTeam")} disabled />
          </div>

          <div className="pt-4 border-t">
            <h3 className="text-lg font-semibold mb-4">{t("account.changePassword")}</h3>
            <form onSubmit={handlePasswordChange} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-password">{t("account.newPassword")}</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={6}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">{t("account.confirmPassword")}</Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={6}
              />
            </div>
              <Button type="submit" disabled={loading}>
                {loading ? t("account.saving") : t("account.changePasswordButton")}
              </Button>
            </form>
          </div>

          <div className="pt-6 border-t">
            <Button variant="destructive" onClick={handleSignOut}>
              {t("account.signOut")}
            </Button>
          </div>
        </CardContent>
      </Card>
      </div>
    </div>
  );
};

export default Account;
