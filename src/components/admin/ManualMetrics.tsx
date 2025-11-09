import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarIcon, Plus } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { z } from "zod";
import { useRetryOperation } from "@/hooks/useRetryOperation";
import { useQueryClient } from "@tanstack/react-query";

const manualMetricsSchema = z.object({
  tasksCompleted: z.number().int().min(0, { message: "Muss 0 oder größer sein" }).max(10000).optional().nullable(),
  storyPoints: z.number().int().min(0, { message: "Muss 0 oder größer sein" }).max(10000).optional().nullable(),
  codeQuality: z.number().int().min(1, { message: "Muss zwischen 1 und 5 sein" }).max(5).optional().nullable(),
  bugsFixed: z.number().int().min(0, { message: "Muss 0 oder größer sein" }).max(10000).optional().nullable(),
  commits: z.number().int().min(0, { message: "Muss 0 oder größer sein" }).max(100000).optional().nullable(),
  pullRequests: z.number().int().min(0, { message: "Muss 0 oder größer sein" }).max(10000).optional().nullable(),
  codeReviews: z.number().int().min(0, { message: "Muss 0 oder größer sein" }).max(10000).optional().nullable(),
  deployments: z.number().int().min(0, { message: "Muss 0 oder größer sein" }).max(1000).optional().nullable(),
  notes: z.string().max(5000, { message: "Notizen dürfen maximal 5000 Zeichen enthalten" }).optional(),
});

interface Team {
  id: string;
  name: string;
}

const ManualMetrics = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string>("");
  const [sprintDate, setSprintDate] = useState<Date>(new Date());
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { executeWithRetry, isRetrying } = useRetryOperation();

  // Performance metrics
  const [tasksCompleted, setTasksCompleted] = useState("");
  const [storyPoints, setStoryPoints] = useState("");
  const [codeQuality, setCodeQuality] = useState("");
  const [bugsFixed, setBugsFixed] = useState("");

  // Activity metrics
  const [commits, setCommits] = useState("");
  const [pullRequests, setPullRequests] = useState("");
  const [codeReviews, setCodeReviews] = useState("");
  const [deployments, setDeployments] = useState("");

  const [notes, setNotes] = useState("");

  useEffect(() => {
    loadTeams();
  }, []);

  const loadTeams = async () => {
    try {
      const { data, error } = await supabase
        .from('teams')
        .select('id, name')
        .order('name');

      if (error) throw error;
      setTeams(data || []);
    } catch (error: any) {
      toast({
        title: t('admin.metricsManagement.toast.errorLoadTitle'),
        description: t('admin.metricsManagement.toast.errorLoadDescription'),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedTeamId) {
      toast({
        title: t('admin.metricsManagement.toast.errorNoTeamTitle'),
        description: t('admin.metricsManagement.toast.errorNoTeamDescription'),
        variant: "destructive",
      });
      return;
    }

    // Validate form data with Zod
    const formData = {
      tasksCompleted: tasksCompleted ? parseInt(tasksCompleted) : null,
      storyPoints: storyPoints ? parseInt(storyPoints) : null,
      codeQuality: codeQuality ? parseInt(codeQuality) : null,
      bugsFixed: bugsFixed ? parseInt(bugsFixed) : null,
      commits: commits ? parseInt(commits) : null,
      pullRequests: pullRequests ? parseInt(pullRequests) : null,
      codeReviews: codeReviews ? parseInt(codeReviews) : null,
      deployments: deployments ? parseInt(deployments) : null,
      notes: notes.trim() || undefined,
    };

    const validation = manualMetricsSchema.safeParse(formData);
    
    if (!validation.success) {
      toast({
        title: t('admin.metricsManagement.toast.errorTitle'),
        description: validation.error.errors[0].message,
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      await executeWithRetry(
        async () => {
          const { error } = await supabase
            .from('manual_metrics')
            .insert({
              team_id: selectedTeamId,
              sprint_date: format(sprintDate, 'yyyy-MM-dd'),
              tasks_completed: tasksCompleted ? parseInt(tasksCompleted) : null,
              story_points_completed: storyPoints ? parseInt(storyPoints) : null,
              code_quality_score: codeQuality ? parseInt(codeQuality) : null,
              bugs_fixed: bugsFixed ? parseInt(bugsFixed) : null,
              commits_count: commits ? parseInt(commits) : null,
              pull_requests_count: pullRequests ? parseInt(pullRequests) : null,
              code_reviews_count: codeReviews ? parseInt(codeReviews) : null,
              deployments_count: deployments ? parseInt(deployments) : null,
              notes: notes.trim() || null,
              created_by: user?.id,
            });
          
          if (error) throw error;
          return {};
        },
        (attempt) => {
          toast({
            title: t('admin.metricsManagement.toast.retryingTitle'),
            description: t('admin.metricsManagement.toast.retryingDescription', { attempt }),
          });
        }
      );

      // Invalidate queries to refresh dashboard
      queryClient.invalidateQueries({ queryKey: ['team-space-scores'] });
      queryClient.invalidateQueries({ queryKey: ['user-space-scores'] });
      queryClient.invalidateQueries({ queryKey: ['team-score-trend'] });

      toast({
        title: t('admin.metricsManagement.toast.successTitle'),
        description: t('admin.metricsManagement.toast.successDescription'),
      });

      // Reset form
      setTasksCompleted("");
      setStoryPoints("");
      setCodeQuality("");
      setBugsFixed("");
      setCommits("");
      setPullRequests("");
      setCodeReviews("");
      setDeployments("");
      setNotes("");
    } catch (error: any) {
      console.error('Manual metrics submission error:', error);
      toast({
        title: t('admin.metricsManagement.toast.errorTitle'),
        description: t('admin.metricsManagement.toast.genericError'),
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div>{t('common.loading')}</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('admin.metricsManagement.title')}</CardTitle>
        <CardDescription>
          {t('admin.metricsManagement.description')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Team *</Label>
              <Select value={selectedTeamId} onValueChange={setSelectedTeamId}>
                <SelectTrigger>
                  <SelectValue placeholder={t('admin.metricsManagement.selectTeam')} />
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

            <div className="space-y-2">
              <Label>{t('admin.metricsManagement.sprintDate')}</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !sprintDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {sprintDate ? format(sprintDate, "PPP") : <span>{t('admin.metricsManagement.sprintDate')}</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={sprintDate}
                    onSelect={(date) => date && setSprintDate(date)}
                    initialFocus
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className="border-t pt-4">
            <h3 className="text-lg font-semibold mb-4">{t('admin.metricsManagement.performanceMetrics')}</h3>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="tasks">{t('admin.metricsManagement.tasksCompleted')}</Label>
                <Input
                  id="tasks"
                  type="number"
                  min="0"
                  value={tasksCompleted}
                  onChange={(e) => setTasksCompleted(e.target.value)}
                  placeholder={t('admin.metricsManagement.placeholders.tasks')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="points">{t('admin.metricsManagement.storyPoints')}</Label>
                <Input
                  id="points"
                  type="number"
                  min="0"
                  value={storyPoints}
                  onChange={(e) => setStoryPoints(e.target.value)}
                  placeholder={t('admin.metricsManagement.placeholders.points')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="quality">{t('admin.metricsManagement.codeQuality')}</Label>
                <Input
                  id="quality"
                  type="number"
                  min="1"
                  max="5"
                  value={codeQuality}
                  onChange={(e) => setCodeQuality(e.target.value)}
                  placeholder={t('admin.metricsManagement.placeholders.quality')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="bugs">{t('admin.metricsManagement.bugsFixed')}</Label>
                <Input
                  id="bugs"
                  type="number"
                  min="0"
                  value={bugsFixed}
                  onChange={(e) => setBugsFixed(e.target.value)}
                  placeholder={t('admin.metricsManagement.placeholders.bugs')}
                />
              </div>
            </div>
          </div>

          <div className="border-t pt-4">
            <h3 className="text-lg font-semibold mb-4">{t('admin.metricsManagement.activityMetrics')}</h3>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="commits">{t('admin.metricsManagement.commits')}</Label>
                <Input
                  id="commits"
                  type="number"
                  min="0"
                  value={commits}
                  onChange={(e) => setCommits(e.target.value)}
                  placeholder={t('admin.metricsManagement.placeholders.commits')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="prs">{t('admin.metricsManagement.pullRequests')}</Label>
                <Input
                  id="prs"
                  type="number"
                  min="0"
                  value={pullRequests}
                  onChange={(e) => setPullRequests(e.target.value)}
                  placeholder={t('admin.metricsManagement.placeholders.prs')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="reviews">{t('admin.metricsManagement.codeReviews')}</Label>
                <Input
                  id="reviews"
                  type="number"
                  min="0"
                  value={codeReviews}
                  onChange={(e) => setCodeReviews(e.target.value)}
                  placeholder={t('admin.metricsManagement.placeholders.reviews')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="deploys">{t('admin.metricsManagement.deployments')}</Label>
                <Input
                  id="deploys"
                  type="number"
                  min="0"
                  value={deployments}
                  onChange={(e) => setDeployments(e.target.value)}
                  placeholder={t('admin.metricsManagement.placeholders.deploys')}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">{t('admin.metricsManagement.notes')}</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('admin.metricsManagement.placeholders.notes')}
              rows={3}
              maxLength={5000}
            />
            <p className="text-xs text-muted-foreground">
              {notes.length}/5000 {t('admin.metricsManagement.charactersLabel')}
            </p>
          </div>

          <Button type="submit" disabled={submitting || isRetrying} className="w-full">
            <Plus className="mr-2 h-4 w-4" />
            {isRetrying 
              ? t('admin.metricsManagement.retrying') 
              : submitting 
                ? t('admin.metricsManagement.saving') 
                : t('admin.metricsManagement.save')
            }
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default ManualMetrics;
