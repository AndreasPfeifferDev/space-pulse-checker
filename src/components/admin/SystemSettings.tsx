import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

export const SystemSettings = () => {
  const [sprintLength, setSprintLength] = useState("14");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const { data, error } = await supabase
      .from("system_settings")
      .select("setting_value")
      .eq("setting_key", "sprint_length_days")
      .single();

    if (error) {
      toast({
        title: "Fehler",
        description: "Einstellungen konnten nicht geladen werden",
        variant: "destructive",
      });
      return;
    }

    if (data) {
      setSprintLength(data.setting_value);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const days = parseInt(sprintLength);
    if (isNaN(days) || days < 1 || days > 365) {
      toast({
        title: "Fehler",
        description: "Bitte geben Sie eine gültige Anzahl von Tagen ein (1-365)",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    const { error } = await supabase
      .from("system_settings")
      .update({ setting_value: sprintLength })
      .eq("setting_key", "sprint_length_days");

    if (error) {
      toast({
        title: "Fehler",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Erfolg",
        description: "Einstellungen wurden gespeichert",
      });
    }
    setLoading(false);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>System-Einstellungen</CardTitle>
        <CardDescription>Konfigurieren Sie globale Einstellungen</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="sprint-length">Sprint-Länge (in Tagen)</Label>
            <Input
              id="sprint-length"
              type="number"
              min="1"
              max="365"
              value={sprintLength}
              onChange={(e) => setSprintLength(e.target.value)}
              required
            />
            <p className="text-sm text-muted-foreground">
              Definiert die Standardlänge eines Sprints für Umfragen und Metriken
            </p>
          </div>
          <Button type="submit" disabled={loading}>
            {loading ? "Wird gespeichert..." : "Einstellungen speichern"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
