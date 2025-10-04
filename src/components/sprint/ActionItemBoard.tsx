import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import ActionItemCard from "./ActionItemCard";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface ActionItem {
  id: string;
  title_de: string;
  title_en: string;
  description_de?: string;
  description_en?: string;
  status: 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  space_dimension?: string;
  space_score?: number;
  assigned_to?: string;
  assigned_to_email?: string;
  due_date?: string;
  estimated_effort_hours?: number;
  actual_effort_hours?: number;
  created_at: string;
  completed_at?: string;
  comment_count?: number;
}

interface ActionItemBoardProps {
  teamId: string;
  sprintDate?: string;
  onCreateNew?: () => void;
}

const ActionItemBoard = ({ teamId, sprintDate, onCreateNew }: ActionItemBoardProps) => {
  const { i18n } = useTranslation();
  const { toast } = useToast();
  const language = i18n.language as 'de' | 'en';
  
  const [items, setItems] = useState<ActionItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadItems();
  }, [teamId, sprintDate]);

  const loadItems = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('sprint_action_items')
        .select(`
          *,
          profiles!sprint_action_items_assigned_to_fkey(email)
        `)
        .eq('team_id', teamId)
        .is('deleted_at', null)
        .order('priority', { ascending: false })
        .order('created_at', { ascending: false });

      if (sprintDate) {
        query = query.eq('sprint_date', sprintDate);
      } else {
        // Get current sprint date (today)
        const today = new Date().toISOString().split('T')[0];
        query = query.eq('sprint_date', today);
      }

      const { data, error } = await query;

      if (error) throw error;

      // Get comment counts for each item
      const itemsWithComments = await Promise.all(
        (data || []).map(async (item) => {
          const { count } = await supabase
            .from('sprint_action_item_comments')
            .select('*', { count: 'exact', head: true })
            .eq('action_item_id', item.id);

          return {
            id: item.id,
            title_de: item.title_de,
            title_en: item.title_en,
            description_de: item.description_de || undefined,
            description_en: item.description_en || undefined,
            status: item.status as 'todo' | 'in_progress' | 'done',
            priority: item.priority as 'low' | 'medium' | 'high',
            space_dimension: item.space_dimension || undefined,
            space_score: item.space_score || undefined,
            assigned_to: item.assigned_to || undefined,
            assigned_to_email: (item.profiles as any)?.email || undefined,
            due_date: item.due_date || undefined,
            estimated_effort_hours: item.estimated_effort_hours || undefined,
            actual_effort_hours: item.actual_effort_hours || undefined,
            created_at: item.created_at,
            completed_at: item.completed_at || undefined,
            comment_count: count || 0
          } as ActionItem;
        })
      );

      setItems(itemsWithComments);
    } catch (error: any) {
      console.error('Error loading action items:', error);
      toast({
        title: language === 'de' ? 'Fehler' : 'Error',
        description: language === 'de' 
          ? 'Aufgaben konnten nicht geladen werden' 
          : 'Failed to load action items',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (itemId: string, newStatus: 'todo' | 'in_progress' | 'done') => {
    try {
      const updateData: any = { status: newStatus };
      
      if (newStatus === 'done') {
        updateData.completed_at = new Date().toISOString();
        // Get current user
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          updateData.completed_by = user.id;
        }
      } else if (newStatus === 'in_progress') {
        updateData.completed_at = null;
        updateData.completed_by = null;
      }

      const { error } = await supabase
        .from('sprint_action_items')
        .update(updateData)
        .eq('id', itemId);

      if (error) throw error;

      toast({
        title: language === 'de' ? 'Erfolg' : 'Success',
        description: language === 'de' 
          ? 'Status wurde aktualisiert' 
          : 'Status updated successfully'
      });

      loadItems();
    } catch (error: any) {
      console.error('Error updating status:', error);
      toast({
        title: language === 'de' ? 'Fehler' : 'Error',
        description: language === 'de' 
          ? 'Status konnte nicht aktualisiert werden' 
          : 'Failed to update status',
        variant: 'destructive'
      });
    }
  };

  const todoItems = items.filter(item => item.status === 'todo');
  const inProgressItems = items.filter(item => item.status === 'in_progress');
  const doneItems = items.filter(item => item.status === 'done');

  const columns = [
    {
      title: language === 'de' ? 'Offen' : 'To Do',
      items: todoItems,
      status: 'todo' as const
    },
    {
      title: language === 'de' ? 'In Bearbeitung' : 'In Progress',
      items: inProgressItems,
      status: 'in_progress' as const
    },
    {
      title: language === 'de' ? 'Fertig' : 'Done',
      items: doneItems,
      status: 'done' as const
    }
  ];

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            {language === 'de' ? 'Lädt...' : 'Loading...'}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">
          {language === 'de' ? 'Sprint Action Items' : 'Sprint Action Items'}
        </h3>
        {onCreateNew && (
          <Button onClick={onCreateNew} size="sm">
            <Plus className="h-4 w-4 mr-1" />
            {language === 'de' ? 'Neue Aufgabe' : 'New Task'}
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {columns.map((column) => (
          <Card key={column.status}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center justify-between">
                <span>{column.title}</span>
                <span className="text-muted-foreground">({column.items.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {column.items.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  {language === 'de' ? 'Keine Aufgaben' : 'No tasks'}
                </p>
              ) : (
                column.items.map((item) => (
                  <ActionItemCard
                    key={item.id}
                    item={item}
                    onStatusChange={handleStatusChange}
                  />
                ))
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default ActionItemBoard;
