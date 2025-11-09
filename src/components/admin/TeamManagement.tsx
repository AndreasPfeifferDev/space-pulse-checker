import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { Plus, Pencil, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useRetryOperation } from "@/hooks/useRetryOperation";

interface Team {
  id: string;
  name: string;
  created_at: string;
}

const TeamManagement = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [teamName, setTeamName] = useState("");
  const { toast } = useToast();
  const { t } = useTranslation();
  const { executeWithRetry } = useRetryOperation();

  useEffect(() => {
    loadTeams();
  }, []);

  const loadTeams = async () => {
    try {
      const { data, error } = await supabase
        .from('teams')
        .select('*')
        .order('name');

      if (error) throw error;
      setTeams(data || []);
    } catch (error: any) {
      toast({
        title: t('admin.teamManagement.toast.errorLoadTitle'),
        description: t('admin.teamManagement.toast.errorLoadDescription'),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!teamName.trim()) {
      toast({
        title: t('admin.teamManagement.toast.errorNameTitle'),
        description: t('admin.teamManagement.toast.errorNameDescription'),
        variant: "destructive",
      });
      return;
    }

    try {
      await executeWithRetry(async () => {
        if (editingTeam) {
          const { error } = await supabase
            .from('teams')
            .update({ name: teamName })
            .eq('id', editingTeam.id);

          if (error) throw error;
        } else {
          const { error } = await supabase
            .from('teams')
            .insert({ name: teamName });

          if (error) throw error;
        }
        return {};
      });

      toast({
        title: editingTeam 
          ? t('admin.teamManagement.toast.successUpdateTitle')
          : t('admin.teamManagement.toast.successCreateTitle'),
        description: editingTeam
          ? t('admin.teamManagement.toast.successUpdateDescription')
          : t('admin.teamManagement.toast.successCreateDescription'),
      });

      setDialogOpen(false);
      setTeamName("");
      setEditingTeam(null);
      loadTeams();
    } catch (error: any) {
      console.error('Team save error:', error);
      toast({
        title: t('admin.teamManagement.toast.errorSaveTitle'),
        description: t('admin.teamManagement.toast.genericError'),
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (teamId: string) => {
    if (!confirm(t('admin.teamManagement.confirmDeleteDescription'))) return;

    try {
      const { error } = await supabase
        .from('teams')
        .delete()
        .eq('id', teamId);

      if (error) throw error;

      toast({
        title: t('admin.teamManagement.toast.successDeleteTitle'),
        description: t('admin.teamManagement.toast.successDeleteDescription'),
      });
      loadTeams();
    } catch (error: any) {
      toast({
        title: t('admin.teamManagement.toast.errorDeleteTitle'),
        description: t('admin.teamManagement.toast.errorDeleteDescription'),
        variant: "destructive",
      });
    }
  };

  const openDialog = (team?: Team) => {
    if (team) {
      setEditingTeam(team);
      setTeamName(team.name);
    } else {
      setEditingTeam(null);
      setTeamName("");
    }
    setDialogOpen(true);
  };

  if (loading) {
    return <div>{t('common.loading')}</div>;
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle>{t('admin.teamManagement.title')}</CardTitle>
            <CardDescription>{t('admin.teamManagement.description')}</CardDescription>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => openDialog()} className="w-full sm:w-auto">
                <Plus className="mr-2 h-4 w-4" />
                {t('admin.teamManagement.createTeam')}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingTeam ? t('admin.teamManagement.editTeam') : t('admin.teamManagement.createTeam')}
                </DialogTitle>
                <DialogDescription>
                  {t('admin.teamManagement.description')}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="team-name">{t('admin.teamManagement.teamName')}</Label>
                  <Input
                    id="team-name"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder={t('admin.teamManagement.teamNamePlaceholder')}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDialogOpen(false)}>
                  {t('admin.teamManagement.cancel')}
                </Button>
                <Button onClick={handleSave}>{t('admin.teamManagement.save')}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {teams.map((team) => (
            <div
              key={team.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 border rounded-lg"
            >
              <div className="flex-1">
                <h3 className="font-semibold">{team.name}</h3>
                <p className="text-sm text-muted-foreground">
                  {t('dashboardComponents.createdAt')} {new Date(team.created_at).toLocaleDateString()}
                </p>
              </div>
              <div className="flex gap-2 w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openDialog(team)}
                  className="flex-1 sm:flex-none"
                >
                  <Pencil className="h-4 w-4 sm:mr-0" />
                  <span className="ml-2 sm:hidden">{t('admin.teamManagement.edit')}</span>
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDelete(team.id)}
                  className="flex-1 sm:flex-none"
                >
                  <Trash2 className="h-4 w-4 sm:mr-0" />
                  <span className="ml-2 sm:hidden">{t('admin.teamManagement.delete')}</span>
                </Button>
              </div>
            </div>
          ))}
          {teams.length === 0 && (
            <p className="text-center text-muted-foreground py-8">
              {t('admin.teams')} - {t('common.loading')}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default TeamManagement;
