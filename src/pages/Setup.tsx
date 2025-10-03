import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

const Setup = () => {
  const [loading, setLoading] = useState(false);
  const [setupComplete, setSetupComplete] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const navigate = useNavigate();
  const { toast } = useToast();

  const adminEmail = "apfeiffer1604@gmail.com";

  const handleSetup = async () => {
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('setup-admin', {
        body: { email: adminEmail },
      });

      if (error) throw error;

      if (data.success) {
        setAdminPassword(data.defaultPassword);
        setSetupComplete(true);
        toast({
          title: "Setup erfolgreich",
          description: "Admin-Account wurde erstellt",
        });
      } else {
        throw new Error(data.error || 'Setup failed');
      }
    } catch (error: any) {
      toast({
        title: "Setup fehlgeschlagen",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>SPACE Metrics - Ersteinrichtung</CardTitle>
          <CardDescription>
            Erstellen Sie den Admin-Account für die Anwendung
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!setupComplete ? (
            <>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  Es wird ein Admin-Account mit folgender E-Mail erstellt:
                </p>
                <p className="font-medium">{adminEmail}</p>
              </div>
              <Button onClick={handleSetup} disabled={loading} className="w-full">
                {loading ? "Wird erstellt..." : "Admin-Account erstellen"}
              </Button>
            </>
          ) : (
            <>
              <div className="space-y-4">
                <div className="p-4 bg-muted rounded-lg space-y-2">
                  <p className="font-medium">Admin-Account wurde erstellt!</p>
                  <p className="text-sm">E-Mail: {adminEmail}</p>
                  <p className="text-sm">Passwort: {adminPassword}</p>
                </div>
                <p className="text-sm text-muted-foreground">
                  Bitte notieren Sie sich das Passwort. Sie können es später in den Account-Einstellungen ändern.
                </p>
                <Button onClick={() => navigate("/auth")} className="w-full">
                  Zur Anmeldung
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Setup;
