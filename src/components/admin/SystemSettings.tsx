import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";

const SystemSettings = () => {
  const [sprintLength, setSprintLength] = useState("14");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const { t } = useTranslation();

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
        title: t('toast.error'),
        description: "Could not load settings",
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
        title: t('toast.error'),
        description: "Please enter a number between 1 and 90",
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
        title: t('toast.success'),
        description: "Settings have been saved",
      });
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div>{t('common.loading')}</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('admin.settings')}</CardTitle>
        <CardDescription>Global configuration of SPACE Metrics Tool</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="sprint-length">Sprint Length (Days)</Label>
          <Input
            id="sprint-length"
            type="number"
            min="1"
            max="90"
            value={sprintLength}
            onChange={(e) => setSprintLength(e.target.value)}
          />
          <p className="text-sm text-muted-foreground">
            Default: 14 days (2 weeks). This setting affects metric calculations
            and email reminder frequency.
          </p>
        </div>
        <Button onClick={handleSave} disabled={saving}>
          {saving ? t('common.loading') : t('common.save')}
        </Button>
      </CardContent>
    </Card>
  );
};

export default SystemSettings;
