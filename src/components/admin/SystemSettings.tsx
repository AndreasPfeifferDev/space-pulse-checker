import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

const SystemSettings = () => {
  const [sprintLength, setSprintLength] = useState("14");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('setting_value')
        .eq('setting_key', 'sprint_length_days')
        .maybeSingle();

      if (error) throw error;
      if (data) {
        setSprintLength(data.setting_value);
      }
    } catch (error: any) {
      toast({
        title: "Fehler",
        description: "Einstellungen konnten nicht geladen werden",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    const days = parseInt(sprintLength);
    if (isNaN(days) || days < 1 || days > 90) {
      toast({
        title: "Fehler",
        description: "Bitte geben Sie eine Zahl zwischen 1 und 90 ein",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from('system_settings')
        .update({ setting_value: sprintLength })
        .eq('setting_key', 'sprint_length_days');

      if (error) throw error;

      toast({
        title: "Erfolg",
        description: "Einstellungen wurden gespeichert",
      });
    } catch (error: any) {
      toast({
        title: "Fehler",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div>Lädt...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>System-Einstellungen</CardTitle>
        <CardDescription>Globale Konfiguration des SPACE Metrics Tools</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="sprint-length">Sprint-Länge (Tage)</Label>
          <Input
            id="sprint-length"
            type="number"
            min="1"
            max="90"
            value={sprintLength}
            onChange={(e) => setSprintLength(e.target.value)}
          />
          <p className="text-sm text-muted-foreground">
            Standard: 14 Tage (2 Wochen). Diese Einstellung beeinflusst die Berechnung
            der Metriken und den E-Mail-Reminder-Rhythmus.
          </p>
        </div>
        <Button onClick={handleSave} disabled={saving}>
          {saving ? "Wird gespeichert..." : "Speichern"}
        </Button>
      </CardContent>
    </Card>
  );
};

export default SystemSettings;
