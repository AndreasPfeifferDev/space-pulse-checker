import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { z } from "zod";

// Schema will be validated with i18n messages in the component
const createActionItemSchema = (t: any) => z.object({
  titleDe: z.string().min(1, { message: t('sprint.validationTitleRequired') }).max(200, { message: t('sprint.validationTitleTooLong') }),
  titleEn: z.string().min(1, { message: t('sprint.validationTitleRequired') }).max(200, { message: t('sprint.validationTitleTooLong') }),
  descriptionDe: z.string().max(5000, { message: t('sprint.validationDescriptionTooLong') }).optional(),
  descriptionEn: z.string().max(5000, { message: t('sprint.validationDescriptionTooLong') }).optional(),
  estimatedEffort: z.number().int().min(0, { message: t('sprint.validationEffortMin') }).max(1000).optional().nullable(),
});

interface CreateActionItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teamId: string;
  sprintDate?: string;
  onSuccess?: () => void;
}

const CreateActionItemDialog = ({
  open,
  onOpenChange,
  teamId,
  sprintDate,
  onSuccess
}: CreateActionItemDialogProps) => {
  const { i18n, t } = useTranslation();
  const { toast } = useToast();
  const language = i18n.language as 'de' | 'en';

  const [titleDe, setTitleDe] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [descriptionDe, setDescriptionDe] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [dimension, setDimension] = useState<string>("");
  const [dueDate, setDueDate] = useState<Date>();
  const [estimatedHours, setEstimatedHours] = useState<string>("");
  const [assignedTo, setAssignedTo] = useState<string>("");
  const [teamMembers, setTeamMembers] = useState<Array<{ id: string; email: string }>>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      loadTeamMembers();
    }
  }, [open, teamId]);

  const loadTeamMembers = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email')
        .eq('team_id', teamId);

      if (error) throw error;
      setTeamMembers(data || []);
    } catch (error) {
      console.error('Error loading team members:', error);
    }
  };

  const handleSubmit = async () => {
    // Validate form data with Zod
    const formData = {
      titleDe,
      titleEn,
      descriptionDe,
      descriptionEn,
      estimatedEffort: estimatedHours ? parseInt(estimatedHours) : null,
    };

    const actionItemSchema = createActionItemSchema(t);
    const validation = actionItemSchema.safeParse(formData);
    
    if (!validation.success) {
      const firstError = validation.error.errors[0];
      toast({
        title: t('sprint.validationError'),
        description: firstError.message,
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const currentSprintDate = sprintDate || new Date().toISOString().split('T')[0];

      const itemData: any = {
        team_id: teamId,
        sprint_date: currentSprintDate,
        title_de: titleDe,
        title_en: titleEn,
        description_de: descriptionDe || null,
        description_en: descriptionEn || null,
        priority,
        status: 'todo',
        created_by: user.id,
        space_dimension: dimension || null,
        due_date: dueDate ? format(dueDate, 'yyyy-MM-dd') : null,
        estimated_effort_hours: estimatedHours ? parseInt(estimatedHours) : null
      };

      if (assignedTo) {
        itemData.assigned_to = assignedTo;
        itemData.assigned_by = user.id;
        itemData.assigned_at = new Date().toISOString();
      }

      const { error } = await supabase
        .from('sprint_action_items')
        .insert([itemData]);

      if (error) throw error;

      toast({
        title: t('toast.success'),
        description: t('sprint.toastCreated')
      });

      resetForm();
      onOpenChange(false);
      if (onSuccess) onSuccess();
    } catch (error: any) {
      console.error('Error creating action item:', error);
      toast({
        title: t('toast.error'),
        description: t('sprint.toastCreateError'),
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setTitleDe("");
    setTitleEn("");
    setDescriptionDe("");
    setDescriptionEn("");
    setPriority('medium');
    setDimension("");
    setDueDate(undefined);
    setEstimatedHours("");
    setAssignedTo("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {t('sprint.createTitle')}
          </DialogTitle>
          <DialogDescription>
            {t('sprint.createDescription')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="title-de">
                {t('sprint.titleGerman')} *
              </Label>
              <Input
                id="title-de"
                value={titleDe}
                onChange={(e) => setTitleDe(e.target.value)}
                placeholder={t('sprint.titleGerman')}
                maxLength={200}
              />
              <p className="text-xs text-muted-foreground">
                {titleDe.length}/200
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="title-en">
                {t('sprint.titleEnglish')} *
              </Label>
              <Input
                id="title-en"
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder={t('sprint.titleEnglish')}
                maxLength={200}
              />
              <p className="text-xs text-muted-foreground">
                {titleEn.length}/200
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="description-de">
                {t('sprint.descriptionGerman')}
              </Label>
              <Textarea
                id="description-de"
                value={descriptionDe}
                onChange={(e) => setDescriptionDe(e.target.value)}
                placeholder={t('sprint.descriptionGerman')}
                rows={3}
                maxLength={5000}
              />
              <p className="text-xs text-muted-foreground">
                {descriptionDe.length}/5000
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description-en">
                {t('sprint.descriptionEnglish')}
              </Label>
              <Textarea
                id="description-en"
                value={descriptionEn}
                onChange={(e) => setDescriptionEn(e.target.value)}
                placeholder={t('sprint.descriptionEnglish')}
                rows={3}
                maxLength={5000}
              />
              <p className="text-xs text-muted-foreground">
                {descriptionEn.length}/5000
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="priority">
                {t('sprint.priority')}
              </Label>
              <Select value={priority} onValueChange={(value: any) => setPriority(value)}>
                <SelectTrigger id="priority" className="bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover z-50">
                  <SelectItem value="low">{t('sprint.priorityLow')}</SelectItem>
                  <SelectItem value="medium">{t('sprint.priorityMedium')}</SelectItem>
                  <SelectItem value="high">{t('sprint.priorityHigh')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="dimension">
                {t('sprint.spaceDimension')}
              </Label>
              <Select value={dimension} onValueChange={setDimension}>
                <SelectTrigger id="dimension" className="bg-background">
                  <SelectValue placeholder={t('sprint.optional')} />
                </SelectTrigger>
                <SelectContent className="bg-popover z-50">
                  <SelectItem value="satisfaction">
                    {t('sprint.dimensionSatisfaction')}
                  </SelectItem>
                  <SelectItem value="performance">{t('sprint.dimensionPerformance')}</SelectItem>
                  <SelectItem value="activity">{t('sprint.dimensionActivity')}</SelectItem>
                  <SelectItem value="communication">
                    {t('sprint.dimensionCommunication')}
                  </SelectItem>
                  <SelectItem value="efficiency">{t('sprint.dimensionEfficiency')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>
                {t('sprint.dueDate')}
              </Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !dueDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dueDate ? format(dueDate, "PPP") : <span>{t('sprint.pickDate')}</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-popover z-50" align="start">
                  <Calendar
                    mode="single"
                    selected={dueDate}
                    onSelect={setDueDate}
                    initialFocus
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label htmlFor="estimated-hours">
                {t('sprint.estimatedHours')}
              </Label>
              <Input
                id="estimated-hours"
                type="number"
                min="0"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="assigned-to">
              {t('sprint.assignTo')}
            </Label>
            <Select value={assignedTo} onValueChange={setAssignedTo}>
              <SelectTrigger id="assigned-to" className="bg-background">
                <SelectValue placeholder={t('sprint.optional')} />
              </SelectTrigger>
              <SelectContent className="bg-popover z-50">
                {teamMembers.map((member) => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading 
              ? t('sprint.creating')
              : t('common.create')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CreateActionItemDialog;
