import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const Index = () => {
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAdminRole();
  }, []);

  const checkAdminRole = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .eq('role', 'admin')
        .maybeSingle();

      setIsAdmin(!!data);
    }
    setLoading(false);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg">Lädt...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="container mx-auto max-w-4xl">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-4xl font-bold">SPACE Metrics Tool</h1>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate("/account")}>
              Account
            </Button>
            {isAdmin && (
              <Button onClick={() => navigate("/admin")}>
                Admin-Verwaltung
              </Button>
            )}
            <Button variant="destructive" onClick={handleSignOut}>
              Abmelden
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Willkommen</CardTitle>
            <CardDescription>
              SPACE Framework für Developer Productivity Metrics
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Wählen Sie oben eine Option aus dem Menü, um zu beginnen.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;
