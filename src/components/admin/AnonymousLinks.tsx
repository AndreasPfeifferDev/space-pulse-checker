import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { Copy, Plus, Trash2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface Team {
  id: string;
  name: string;
}

interface AnonymousLink {
  id: string;
  team_id: string;
  link_token: string;
  created_at: string;
  is_active: boolean;
  teams: { name: string };
}

const AnonymousLinks = () => {
  const [links, setLinks] = useState<AnonymousLink[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { t } = useTranslation();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [linksResult, teamsResult] = await Promise.all([
        supabase
          .from('anonymous_links')
          .select('*, teams!fk_anonymous_links_team(name)')
          .order('created_at', { ascending: false }),
        supabase
          .from('teams')
          .select('id, name')
          .order('name'),
      ]);

      if (linksResult.error) throw linksResult.error;
      if (teamsResult.error) throw teamsResult.error;

      setLinks(linksResult.data || []);
      setTeams(teamsResult.data || []);
    } catch (error: any) {
      toast({
        title: t('admin.links.toast.errorLoadTitle'),
        description: t('admin.links.toast.errorLoadDescription'),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const generateLink = async () => {
    if (!selectedTeamId) {
      toast({
        title: t('admin.links.toast.errorNoTeamTitle'),
        description: t('admin.links.toast.errorNoTeamDescription'),
        variant: "destructive",
      });
      return;
    }

    try {
      const token = crypto.randomUUID();
      const { error } = await supabase
        .from('anonymous_links')
        .insert({
          team_id: selectedTeamId,
          link_token: token,
        });

      if (error) throw error;

      toast({
        title: t('admin.links.toast.successCreateTitle'),
        description: t('admin.links.toast.successCreateDescription'),
      });
      loadData();
    } catch (error: any) {
      toast({
        title: t('admin.links.toast.errorCreateTitle'),
        description: t('admin.links.toast.errorCreateDescription'),
        variant: "destructive",
      });
    }
  };

  const copyLink = (token: string) => {
    const url = `${window.location.origin}/survey/${token}`;
    navigator.clipboard.writeText(url);
    toast({
      title: t('admin.links.toast.copiedTitle'),
      description: t('admin.links.toast.copiedDescription'),
    });
  };

  const deleteLink = async (linkId: string) => {
    if (!confirm(t('admin.teamManagement.confirmDeleteDescription'))) return;

    try {
      const { error } = await supabase
        .from('anonymous_links')
        .delete()
        .eq('id', linkId);

      if (error) throw error;

      toast({
        title: t('admin.links.toast.successUpdateTitle'),
        description: t('admin.links.toast.successUpdateDescription'),
      });
      loadData();
    } catch (error: any) {
      toast({
        title: t('admin.links.toast.errorUpdateTitle'),
        description: t('admin.links.toast.errorUpdateDescription'),
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return <div>{t('common.loading')}</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-foreground">{t('admin.links.title')}</CardTitle>
        <CardDescription className="text-muted-foreground">
          {t('admin.links.description')}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex flex-col sm:flex-row gap-4 sm:items-end">
          <div className="flex-1 space-y-2">
            <Label>{t('admin.links.selectTeam')}</Label>
            <Select value={selectedTeamId} onValueChange={setSelectedTeamId}>
              <SelectTrigger>
                <SelectValue placeholder={t('admin.links.selectTeamPlaceholder')} />
              </SelectTrigger>
              <SelectContent>
                {teams.map((team) => (
                  <SelectItem key={team.id} value={team.id}>
                    {team.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={generateLink} className="w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            {t('admin.links.createLink')}
          </Button>
        </div>

        <div className="space-y-4">
          {links.map((link) => (
            <div
              key={link.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 border rounded-lg"
            >
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold">{(link.teams as any).name}</h3>
                <p className="text-sm text-muted-foreground font-mono break-all">
                  {window.location.origin}/survey/{link.link_token}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Erstellt am {new Date(link.created_at).toLocaleDateString('de-DE')}
                </p>
              </div>
              <div className="flex gap-2 w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyLink(link.link_token)}
                  className="flex-1 sm:flex-none"
                >
                  <Copy className="h-4 w-4 sm:mr-0" />
                  <span className="ml-2 sm:hidden">{t('admin.links.copyLink')}</span>
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => deleteLink(link.id)}
                  className="flex-1 sm:flex-none"
                >
                  <Trash2 className="h-4 w-4 sm:mr-0" />
                  <span className="ml-2 sm:hidden">{t('common.delete')}</span>
                </Button>
              </div>
            </div>
          ))}
          {links.length === 0 && (
            <p className="text-center text-muted-foreground py-8">
              Keine Links vorhanden
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default AnonymousLinks;
