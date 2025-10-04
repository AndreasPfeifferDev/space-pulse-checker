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

const actionItemSchema = z.object({
  titleDe: z.string().min(1, { message: "Deutscher Titel erforderlich" }).max(200, { message: "Titel zu lang (max 200 Zeichen)" }),
  titleEn: z.string().min(1, { message: "Englischer Titel erforderlich" }).max(200, { message: "Titel zu lang (max 200 Zeichen)" }),
  descriptionDe: z.string().max(5000, { message: "Beschreibung zu lang (max 5000 Zeichen)" }).optional(),
  descriptionEn: z.string().max(5000, { message: "Beschreibung zu lang (max 5000 Zeichen)" }).optional(),
  estimatedEffort: z.number().int().min(0, { message: "Muss 0 oder größer sein" }).max(1000).optional().nullable(),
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
  const { i18n } = useTranslation();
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

    const validation = actionItemSchema.safeParse(formData);
    
    if (!validation.success) {
      const firstError = validation.error.errors[0];
      toast({
        title: language === 'de' ? 'Validierungsfehler' : 'Validation Error',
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
        title: language === 'de' ? 'Erfolg' : 'Success',
        description: language === 'de' 
          ? 'Aufgabe wurde erstellt' 
          : 'Task created successfully'
      });

      resetForm();
      onOpenChange(false);
      if (onSuccess) onSuccess();
    } catch (error: any) {
      console.error('Error creating action item:', error);
      toast({
        title: language === 'de' ? 'Fehler' : 'Error',
        description: language === 'de' 
          ? 'Aufgabe konnte nicht erstellt werden' 
          : 'Failed to create task',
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
            {language === 'de' ? 'Neue Aufgabe erstellen' : 'Create New Task'}
          </DialogTitle>
          <DialogDescription>
            {language === 'de' 
              ? 'Erstellen Sie eine neue Action Item für Ihren Sprint' 
              : 'Create a new action item for your sprint'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="title-de">
                {language === 'de' ? 'Titel (Deutsch)' : 'Title (German)'} *
              </Label>
              <Input
                id="title-de"
                value={titleDe}
                onChange={(e) => setTitleDe(e.target.value)}
                placeholder={language === 'de' ? 'Deutscher Titel' : 'German title'}
                maxLength={200}
              />
              <p className="text-xs text-muted-foreground">
                {titleDe.length}/200
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="title-en">
                {language === 'de' ? 'Titel (Englisch)' : 'Title (English)'} *
              </Label>
              <Input
                id="title-en"
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder={language === 'de' ? 'Englischer Titel' : 'English title'}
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
                {language === 'de' ? 'Beschreibung (Deutsch)' : 'Description (German)'}
              </Label>
              <Textarea
                id="description-de"
                value={descriptionDe}
                onChange={(e) => setDescriptionDe(e.target.value)}
                placeholder={language === 'de' ? 'Deutsche Beschreibung' : 'German description'}
                rows={3}
                maxLength={5000}
              />
              <p className="text-xs text-muted-foreground">
                {descriptionDe.length}/5000
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description-en">
                {language === 'de' ? 'Beschreibung (Englisch)' : 'Description (English)'}
              </Label>
              <Textarea
                id="description-en"
                value={descriptionEn}
                onChange={(e) => setDescriptionEn(e.target.value)}
                placeholder={language === 'de' ? 'Englische Beschreibung' : 'English description'}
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
                {language === 'de' ? 'Priorität' : 'Priority'}
              </Label>
              <Select value={priority} onValueChange={(value: any) => setPriority(value)}>
                <SelectTrigger id="priority" className="bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover z-50">
                  <SelectItem value="low">{language === 'de' ? 'Niedrig' : 'Low'}</SelectItem>
                  <SelectItem value="medium">{language === 'de' ? 'Mittel' : 'Medium'}</SelectItem>
                  <SelectItem value="high">{language === 'de' ? 'Hoch' : 'High'}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="dimension">
                {language === 'de' ? 'SPACE Dimension' : 'SPACE Dimension'}
              </Label>
              <Select value={dimension} onValueChange={setDimension}>
                <SelectTrigger id="dimension" className="bg-background">
                  <SelectValue placeholder={language === 'de' ? 'Optional' : 'Optional'} />
                </SelectTrigger>
                <SelectContent className="bg-popover z-50">
                  <SelectItem value="satisfaction">
                    {language === 'de' ? 'Zufriedenheit' : 'Satisfaction'}
                  </SelectItem>
                  <SelectItem value="performance">Performance</SelectItem>
                  <SelectItem value="activity">{language === 'de' ? 'Aktivität' : 'Activity'}</SelectItem>
                  <SelectItem value="communication">
                    {language === 'de' ? 'Kommunikation' : 'Communication'}
                  </SelectItem>
                  <SelectItem value="efficiency">{language === 'de' ? 'Effizienz' : 'Efficiency'}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>
                {language === 'de' ? 'Fälligkeitsdatum' : 'Due Date'}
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
                    {dueDate ? format(dueDate, "PPP") : <span>{language === 'de' ? 'Datum wählen' : 'Pick a date'}</span>}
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
                {language === 'de' ? 'Geschätzte Stunden' : 'Estimated Hours'}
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
              {language === 'de' ? 'Zuweisen an' : 'Assign to'}
            </Label>
            <Select value={assignedTo} onValueChange={setAssignedTo}>
              <SelectTrigger id="assigned-to" className="bg-background">
                <SelectValue placeholder={language === 'de' ? 'Optional' : 'Optional'} />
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
            {language === 'de' ? 'Abbrechen' : 'Cancel'}
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading 
              ? (language === 'de' ? 'Erstelle...' : 'Creating...') 
              : (language === 'de' ? 'Erstellen' : 'Create')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CreateActionItemDialog;
