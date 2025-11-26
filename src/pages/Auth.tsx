import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

const Auth = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [isInvited, setIsInvited] = useState(false);
  const [invitationProcessed, setInvitationProcessed] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [codeValidation, setCodeValidation] = useState<{
    valid: boolean;
    team_name?: string;
    error?: string;
  }>({ valid: false });
  const [activeTab, setActiveTab] = useState("signin");
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    // Check if user arrived via invitation link
    const params = new URLSearchParams(window.location.search);
    const invited = params.get("invited") === "true";
    const tokenHash = window.location.hash;
    
    if (invited && tokenHash) {
      setIsInvited(true);
      handleInvitationToken(tokenHash);
    }

    // Check if user is already logged in
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session && !invited) {
        navigate("/");
      }
    });
  }, [navigate]);

  const handleInvitationToken = async (tokenHash: string) => {
    try {
      // Supabase will automatically handle the token verification
      // We just need to listen for the auth state change
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (event === 'SIGNED_IN' && session && !invitationProcessed) {
          setInvitationProcessed(true);
          const userEmail = session.user.email || "";
          setEmail(userEmail);
          
          toast({
            title: "Invitation verified",
            description: "Please set your password to complete the setup.",
          });
          
          subscription.unsubscribe();
        }
      });
    } catch (error: any) {
      console.error("Error processing invitation:", error);
      toast({
        title: "Invitation error",
        description: "There was an issue processing your invitation. Please contact support.",
        variant: "destructive",
      });
    }
  };

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Update the user's password
      const { error } = await supabase.auth.updateUser({
        password: password,
      });

      if (error) throw error;

      // Invalidate auth cache immediately
      await queryClient.invalidateQueries({ queryKey: ['session'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-status'] });

      toast({
        title: "Password set successfully",
        description: "Your account is now ready. Redirecting to dashboard...",
      });

      // Small delay to ensure session is fully established
      setTimeout(() => {
        navigate("/");
      }, 100);
    } catch (error: any) {
      toast({
        title: "Failed to set password",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      // Invalidate auth cache immediately
      await queryClient.invalidateQueries({ queryKey: ['session'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-status'] });

      toast({
        title: "Erfolgreich angemeldet",
        description: "Willkommen zurück!",
      });

      // Small delay to ensure session is fully established
      setTimeout(() => {
        navigate("/");
      }, 100);
    } catch (error: any) {
      toast({
        title: "Anmeldung fehlgeschlagen",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const validateJoinCode = async () => {
    if (!joinCode) {
      setCodeValidation({ valid: false });
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke("validate-join-code", {
        body: { code: joinCode },
      });

      if (error) throw error;

      setCodeValidation(data);
    } catch (error: any) {
      setCodeValidation({ valid: false, error: "Failed to validate code" });
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
        },
      });

      if (authError) throw authError;

      // Invalidate auth cache
      await queryClient.invalidateQueries({ queryKey: ['session'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-status'] });

      // Apply join code if provided
      if (joinCode && authData.user) {
        const { data: codeData, error: codeError } = await supabase.functions.invoke(
          "apply-join-code",
          {
            body: { code: joinCode, user_id: authData.user.id },
          }
        );

        if (codeError) {
          console.error("Failed to apply join code:", codeError);
        } else if (codeData?.success) {
          toast({
            title: "Registrierung erfolgreich",
            description: `Willkommen im Team: ${codeData.team_name}`,
          });
        }
      } else {
        toast({
          title: "Registrierung erfolgreich",
          description: "Sie können sich jetzt anmelden.",
        });
      }

      setActiveTab("signin");
    } catch (error: any) {
      toast({
        title: "Registrierung fehlgeschlagen",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Show password setup form if user arrived via invitation
  if (isInvited && invitationProcessed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Welcome to SPACE Metrics Tool</CardTitle>
            <CardDescription>Set your password to complete your account setup</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSetPassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="invited-email">Email</Label>
                <Input
                  id="invited-email"
                  type="email"
                  value={email}
                  disabled
                  className="bg-muted"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="invited-password">Choose Your Password</Label>
                <Input
                  id="invited-password"
                  type="password"
                  placeholder="Enter a secure password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
                <p className="text-sm text-muted-foreground">
                  Must be at least 6 characters long
                </p>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Setting password..." : "Complete Setup"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>SPACE Metrics Tool</CardTitle>
          <CardDescription>
            {isInvited 
              ? "Processing your invitation..." 
              : "Melden Sie sich an oder erstellen Sie ein Konto"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isInvited ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="signin">Anmelden</TabsTrigger>
                <TabsTrigger value="signup">Registrieren</TabsTrigger>
              </TabsList>
            <TabsContent value="signin">
              <form onSubmit={handleSignIn} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signin-email">E-Mail</Label>
                  <Input
                    id="signin-email"
                    type="email"
                    placeholder="ihre@email.de"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signin-password">Passwort</Label>
                  <Input
                    id="signin-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Wird angemeldet..." : "Anmelden"}
                </Button>
              </form>
            </TabsContent>
            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-email">E-Mail</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    placeholder="ihre@email.de"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-password">Passwort</Label>
                  <Input
                    id="signup-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="join-code">{t("auth.joinCodeLabel")}</Label>
                  <Input
                    id="join-code"
                    type="text"
                    placeholder="TEAM-XXXX-YYYY"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    onBlur={validateJoinCode}
                  />
                  {codeValidation.valid && codeValidation.team_name && (
                    <p className="text-sm text-green-600">
                      ✓ Joining: {codeValidation.team_name}
                    </p>
                  )}
                  {codeValidation.error && (
                    <p className="text-sm text-destructive">
                      {codeValidation.error}
                    </p>
                  )}
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Wird registriert..." : "Registrieren"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
