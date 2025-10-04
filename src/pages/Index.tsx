import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Navigation from "@/components/Navigation";

const Index = () => {
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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

    checkAdminRole();
  }, []);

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
    <div className="min-h-screen bg-background p-6 pt-20">
      <Navigation />
      <div className="container mx-auto max-w-4xl">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h1 className="text-2xl sm:text-4xl font-bold">SPACE Metrics Tool</h1>
          <div className="flex flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => navigate("/account")} className="w-full sm:w-auto">
              Account
            </Button>
            {isAdmin && (
              <Button onClick={() => navigate("/admin")} className="w-full sm:w-auto">
                Admin-Verwaltung
              </Button>
            )}
            <Button variant="destructive" onClick={handleSignOut} className="w-full sm:w-auto">
              Abmelden
            </Button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => navigate("/dashboard")}>
            <CardHeader>
              <CardTitle>Dashboard</CardTitle>
              <CardDescription>
                Ihre persönlichen und Team-Metriken
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Sehen Sie alle SPACE-Metriken: Satisfaction, Performance, Activity, Communication, Efficiency
              </p>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => navigate("/survey")}>
            <CardHeader>
              <CardTitle>Umfrage ausfüllen</CardTitle>
              <CardDescription>
                Teilen Sie Ihre aktuelle Einschätzung
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Bewerten Sie Satisfaction, Well-Being, Collaboration, Communication & Efficiency
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Index;
